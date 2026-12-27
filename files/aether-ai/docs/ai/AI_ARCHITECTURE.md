# AI Architecture
| Engine | Method | LLM? |
|---|---|---|
| Cognitive | BKT, later IRT | No |
| Agents | LangGraph | Yes |
| Knowledge | RAG, embeddings, NetworkX | Extraction only |
| Retention | Spaced repetition, forgetting curve | No |
| Digital Twin | Monte Carlo | No |
| Multimodal | PyMuPDF, OCR, speech, multimodal LLM | Partly |

All engines share the learner model. The LLM proposes; validated code writes state.

```python
class LLMProvider(Protocol):
    async def generate(self, request: LLMRequest) -> LLMResponse: ...
    def stream(self, request: LLMRequest) -> AsyncIterator[str]: ...
```
