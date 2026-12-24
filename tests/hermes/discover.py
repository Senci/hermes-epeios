"""Asks Hermes' own loader for this plugin's skills and MCP server. Run through check.sh."""

import asyncio
import json
import os
import re
import sys
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

from hermes_cli.plugins import discover_plugins, get_plugin_manager
from tools.skills_tool import skill_view, skills_list

repo = Path(sys.argv[1])
expected = {f"epeios:{path.parent.name}" for path in repo.glob("skills/*/SKILL.md")}

discover_plugins()
listed = {skill["name"] for skill in json.loads(skills_list())["skills"]}
assert expected <= listed, f"not listed: {sorted(expected - listed)}"

for name in sorted(expected):
    skill = json.loads(skill_view(name))
    assert skill["success"], (name, skill)
    assert "${HERMES_SKILL_DIR}" not in skill["content"] or "does not replace" in skill["content"], name
    for path in re.findall(r'node "([^"]+epeios\.mjs)"', skill["content"]):
        assert os.path.exists(path), (name, path)
    for path in (skill.get("linked_files") or {}).get("references", []):
        assert json.loads(skill_view(name, path))["success"], (name, path)
print(f"{len(expected)} skills discovered and loaded")


async def tools() -> list[str]:
    config = json.loads((repo / "mcp.json").read_text())["mcpServers"]["svelte"]
    server = StdioServerParameters(command=config["command"], args=config["args"])
    async with stdio_client(server) as (read, write), ClientSession(read, write) as session:
        await session.initialize()
        return sorted(tool.name for tool in (await session.list_tools()).tools)


manager = get_plugin_manager()
found = asyncio.run(asyncio.wait_for(tools(), 120))
assert {"get-documentation", "list-sections", "svelte-autofixer"} <= set(found), found
print("MCP tools:", ", ".join(found))
