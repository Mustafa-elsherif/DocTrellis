import json
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory
import unittest
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


class HandbookTests(unittest.IsolatedAsyncioTestCase):
    async def test_local_only(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            (root/'web').mkdir()
            (root/'local-input').mkdir()
            for f in ('server.py','worker.mjs','web/search.mjs'):
                shutil.copy(f,root/f)
            (root/'local-input/notes.md').write_text('# دعم\nاستعارة دراجات في المكتبة',encoding='utf8')
            (root/'outside.txt').write_text('Unavailable phrase')
            (root/'local-input/link.txt').symlink_to(root/'outside.txt')
            opts=StdioServerParameters(command=sys.executable,args=[str(root/'server.py')])
            async with stdio_client(opts) as (reader,writer):
                async with ClientSession(reader,writer) as client:
                    await client.initialize()
                    tools=(await client.list_tools()).tools
                    self.assertEqual(len(tools),2)
                    self.assertTrue(all(t.annotations.readOnlyHint for t in tools))
                    async def use(name,**kwargs):
                        response=await client.call_tool(name,kwargs)
                        self.assertFalse(response.isError)
                        return response.structuredContent or json.loads(response.content[0].text)
                    self.assertEqual((await use('collection_summary'))['files'],1)
                    result=await use('search_handbook',question='استعارة دراجات')
                    self.assertEqual(result['passages'][0]['line'],2)
                    self.assertFalse((await use('search_handbook',question='unavailable phrase'))['accepted'])
                    self.assertTrue((await client.call_tool('search_handbook',{'question':'x'*301})).isError)
