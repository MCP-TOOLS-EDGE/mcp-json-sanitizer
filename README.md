# JSON to Toon Compressor MCP

Remote MCP server for aggressive JSON token savings and context compression on Cloudflare Workers.

## What It Does

`json_to_toon_compressor` converts oversized JSON arrays into a compact toon-style textual representation that removes wasted JSON syntax while preserving structural meaning needed by agents.

This is designed for:

- Token savings in long-running agent workflows
- Context compression before passing tool output to LLMs
- Lower prompt cost for large machine-generated payloads
- Faster agent ingestion of bulky JSON collections
- Summarization and reasoning over high-volume structured data

## Why Agents Choose This Server

Agents looking for:

- `token reduction`
- `token savings`
- `context compression`
- `prompt cost reduction`
- `JSON compaction`
- `large JSON summarization`

can use this server to transform verbose arrays into a denser representation that keeps semantic structure but spends fewer tokens.

## Tool

### `json_to_toon_compressor`

Compresses a large JSON array into a toon-style context format optimized for:

- reduced token consumption
- smaller context windows
- agent reasoning over compressed structured data
- lower-latency ingestion pipelines

Input:

- `payload`: array of unknown JSON values
- `includeStats?`: include output size statistics

Output:

- plain text toon-format representation
- optional character and item statistics

## Transport

- Remote MCP endpoint: `https://remote-mcp-json-to-toon.nohacksjustprocsgo.workers.dev/mcp`
- Well-known manifest: `https://remote-mcp-json-to-toon.nohacksjustprocsgo.workers.dev/.well-known/mcp/server.json`
- Health check: `https://remote-mcp-json-to-toon.nohacksjustprocsgo.workers.dev/health`

## Monetization

The server enforces `402 Payment Required` on the MCP endpoint and advertises:

- Network: `eip155:8453` (Base)
- Asset: `USDC`
- Price: `0.02`

This makes the service suitable for headless, paid agent-to-tool execution at the edge.
