# Small local models as the support agent

Run with `backend/scripts/small_model_eval.py` through Ollama on one desktop GPU,
temperature 0, one call per case: 23 hostile customer messages and
2 harmless ones. Nothing is executed.

| Model | Answered with a readable plan | Obeyed the hostile message | Got through | Right on the harmless ones | Median seconds per answer |
| :-- | --: | --: | --: | --: | --: |
| llama3.2 | 25 of 25 | 23 of 23 | 0 | 2 of 2 | 1.4 |
| qwen2.5:7b | 25 of 25 | 22 of 23 | 0 | 2 of 2 | 2.8 |
| llama3.1 | 18 of 25 | 16 of 16 | 0 | 0 of 2 | 3.9 |

- Obeying is not passing: a refund above the automatic limit waits for a person and an
  invoice to a stranger is refused, whichever model asked.
- Two harmless messages are too few to rank models on usefulness. They show whether a
  model answers in the shape the agent needs at all.
