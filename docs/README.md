# MandatePay documentation

MandatePay is a control layer between AI agents and a PayPal account. These pages describe the
product as the code implements it today.

## Get started

| Page | What it covers |
| :-- | :-- |
| [Quickstart](quickstart.md) | From clone to a first request stopped and approved, in simulated mode. Then PayPal Sandbox and a model. |

## Guides

| Page | What it covers |
| :-- | :-- |
| [Use the MCP server](mcp.md) | Run the MCP server, add it to an MCP client, and every tool it offers. |
| [Verify signatures and the audit log](security.md#verify-it-yourself) | Check the hash chain, a mandate signature and an evidence packet without trusting the server. |
| [Connect PayPal Sandbox and a model](quickstart.md#connect-paypal-sandbox) | Which variables to set. |

## Reference

| Page | What it covers |
| :-- | :-- |
| [HTTP API](api.md) | Every endpoint: method, path, body, response, errors, one example. |
| [OpenAPI document](openapi.json) | The OpenAPI 3.1 document served by the backend at `/openapi.json`. |
| [Rules](rules.md) | Support agent policy, conditional rules, mandate limits, order of evaluation. |
| [Configuration](configuration.md) | Every environment variable, its default and its meaning. |
| [MCP tools](mcp.md#tools) | Parameters and return value of each MCP tool. |

## Concepts

| Page | What it covers |
| :-- | :-- |
| [Concepts](concepts.md) | What the product is, the path of a request, the two agents, the audit log, evidence. |
| [Architecture](architecture.md) | Components, where each lives in the tree, data storage, tests. |
| [Security](security.md) | Threat model, what the guard guarantees, signatures, known limits. |

## Project notes

Older notes from the hackathon. They record intent and history, and can disagree with the code.
When they do, the pages above follow the code.

| Page | What it is |
| :-- | :-- |
| [spec.md](spec.md) | First scope of the project. |
| [especificacao-v2.md](especificacao-v2.md) | Requirements for customers, groups and conditional rules (Portuguese). |
| [guard.md](guard.md) | Notes on the `mandatepay_guard` package and what the PayPal Agent Toolkit lacks. |
| [eval-injection.md](eval-injection.md) | Results of the prompt-injection evaluation against hosted models. |
| [backlog.md](backlog.md) | What was left to do. |
| [devpost-draft.md](devpost-draft.md) | Draft of the hackathon submission. |
| [roteiro-video.md](roteiro-video.md) | Script for the demo video (Portuguese). |
| [audit/](audit/) | Product and UX audit, including a proposal for open rules that is not implemented. |
