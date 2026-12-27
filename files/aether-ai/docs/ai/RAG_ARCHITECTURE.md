# RAG
Upload → type and size check → parse (OCR if needed) → chunk by heading (~500–800 tokens, ~15% overlap, to be tuned) → embed → Chroma.

Metadata: `owner_id, classroom_id, scope, document_id, page`.

Retrieval applies the permission filter **inside** the query, never after it, then retrieves top-k, optionally reranks, and returns citations with page numbers. Deleting a document deletes its chunks and vectors. Changing the embedding model requires re-indexing. Low-confidence retrieval is stated to the learner.
