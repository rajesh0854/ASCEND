# AI, ML, Deep Learning & GenAI Technical Questions

Total unique questions: **426** (from 620 extracted mentions across 159 transcripts)

---

1. Can BM25 scores (e.g., 5.0 vs. 4.8) from two different search shards be directly compared, and under what conditions (global vs. local document frequency and average document length)?

2. What guardrails, context-window management, chunking, metadata filtering, and token-budget strategies did you implement in your AI incident response system to control token consumption, cost, and hallucinations?

3. Do you rely on the LLM for every single failure in the incident response system, or how do you combine rule-based analysis, statistical anomaly detection, traditional ML, and model routing?

4. Which traditional ML algorithms and text feature extraction techniques (e.g., Random Forest, Logistic Regression, TF-IDF) did you use for log/metric failure classification, and why?

5. If your AI incident response RAG system returns an incorrect answer, how do you systematically debug whether the root cause is in query parsing, vector retrieval, tool calling, prompt/context construction, LLM reasoning, or output post-processing?

6. Explain your document indexing and query-time retrieval pipeline (chunk size/overlap, embeddings, metadata filtering, cosine similarity, top-k, re-ranking, deduplication, and token budgeting).

7. Explain the multi-agent architecture on Amazon Bedrock (Triage, Evidence, and Policy/Notification agents), how they produce structured JSON findings, and the data sources they use.

8. How does your multi-agent infringement system determine confidence scores and decide between straight-through automation versus routing to human review?

9. How did you address LLM hallucinations and inconsistent recommendations in your automated infringement pipeline?

10. Why did you use LLMs/agents instead of a purely deterministic rule-based or library-based approach for infringement investigations, and what percentage of cases still go to human review?

11. With the rapid evolution of AI agents and models (Claude, GPT, Gemini), where do you see AI agent technology and industry adoption heading over the next two years?

12. Which specific foundation models (Claude Opus, Sonnet, Haiku; GPT) did you assign to the Triage, Evidence, and Notification agents, and what drove each model choice?

13. How do you invoke Amazon Bedrock (Converse/ConverseStream APIs, low temperature, structured JSON schemas) and enforce validation/confidence thresholds (e.g., 80%) in your agent workflow?

14. Which Claude model versions did you use across the project's lifecycle (e.g., Claude 3.5 Sonnet/Haiku to newer Opus/Sonnet versions), and how do you handle model upgrades under internal compliance policies?

15. What is the fundamental difference between a standard LLM-powered chatbot and a true agentic AI system?

16. Is RAG still useful given modern LLMs' stronger reasoning capabilities and larger context windows, and when would you use RAG versus placing context directly in the prompt?

17. For an agent accessing internal architecture docs and ADRs in a repository, how does Model Context Protocol (MCP) help compared to a sandbox or custom integrations, and what is your build-vs.-buy approach?

18. How do you evaluate an AI agent after production deployment across output quality, execution/tool-use accuracy, and production performance (including golden datasets and regression evals)?

19. A creative writing GenAI application is reproducing copyrighted material—how would you isolate whether it comes from model memorization, RAG retrieval, prompts/caching, or fine-tuning data, and how would you prevent reproduction without overly restricting creativity?

20. A production LLM chatbot is exhibiting demographic bias or inappropriate outputs—how would you contain the incident and isolate whether the bias originates in the base model, fine-tuning/LoRA, prompts/memory, RAG retrieval, or safety guardrails?

21. After fine-tuning an LLM, its behavior becomes inconsistent or degrades compared to the base model—how do you diagnose causes such as training data quality, catastrophic forgetting, LoRA hyperparameters, or inference/template mismatches, and safely remediate it?

22. What LLMs, embedding models, and data modalities (e.g., text, tabular, image, speech) have you worked with in your RAG and multimodal AI pipelines?

23. Do you have experience with knowledge graphs and ontologies, what is the difference between an ontology and a knowledge graph, and how can they support RAG (such as multi-hop reasoning and entity resolution)?

24. Walk through a key enterprise RAG or multi-agent AI project you have built, including the tools used (such as LangChain, LlamaIndex, LangGraph, and Pinecone) and its measurable business impact.

25. Describe the specific use case and agent breakdown (such as intake, retrieval, validation, investigation, and resolution agents) of your multi-agent workflow.

26. Walk through the end-to-end architecture of your RAG pipeline, covering offline document ingestion and indexing versus online query processing, PGVector storage, metadata filtering, and LLM generation on AWS Bedrock.

27. Explain your RAG document parsing and chunking strategy in detail—how did you parse different file formats (including scanned PDFs with OCR), why did you choose 500–800 token chunks with overlap, and what alternative chunking approaches (such as section-aware chunking) did you consider?

28. Explain the architecture of a production multi-agent system you built using LangGraph (such as your enterprise payroll AI copilot), why you chose LangGraph over sequential chains, and the roles of each agent.

29. How does shared state work across agents in a LangGraph multi-agent workflow, and what advantages does it provide (such as checkpointing and conditional routing)?

30. How did you implement short-term conversational memory, long-term persistent memory, and semantic memory in your agentic system—how was each stored, how did retrieval work, and how did you handle isolation, token optimization, and PII governance?

31. How did you implement semantic caching in your RAG copilot, including similarity threshold tuning, preventing false hits (via user permissions, context, and policy versions), and evaluating cache accuracy?

32. Walk through your recent RAG project (such as medical coding from medical charts), including document extraction (e.g., Amazon Textract for OCR/PDFs) and hybrid retrieval combining BM25 and semantic search with weighted reciprocal rank fusion (RRF).

33. Why did you choose LangGraph over LangChain for your multi-agent architecture, and how do they compare in terms of parallel/independent agent execution, error handling, tracing, and reliability?

34. What are the trade-offs between fine-tuning (such as PEFT or full fine-tuning) and RAG, and why did you choose RAG for your domain use case?

35. How did you determine your RAG chunking and embedding strategy (e.g., chunk size, section-wise and semantic chunking, overlap, embedding dimensions), and how do you handle corrupted or invalid chunks?

36. How do you measure and evaluate retrieval quality in a RAG pipeline (e.g., precision, recall, F1 score, and confidence thresholds)?

37. Walk through your background and a recent GenAI/RAG project you built (including document extraction, hybrid search, and ranking).

38. What happens in a RAG pipeline when the vector database is unavailable or returns no documents, and how does that lead to LLM hallucinations?

39. Why did you choose LangGraph over LangChain for building multi-agent systems?

40. How do you benchmark and compare LangGraph versus LangChain in terms of performance, error handling, and reliability?

41. When would you choose RAG over fine-tuning (such as PEFT vs. full fine-tuning), and what are the trade-offs?

42. How do you determine your RAG chunking strategy (chunk size, section-wise and semantic chunking), embedding model and dimensions, and how do you handle corrupted chunks?

43. How do you evaluate retrieval quality in a RAG pipeline, and what metrics (e.g., precision, recall, F1 score) and thresholds do you use?

44. How do you detect, trace the root cause of, and mitigate hallucinations in a RAG system?

45. Walk through a GenAI/RAG knowledge assistant project you built, including citation-based grounding and your multi-level evaluation framework.

46. How do you distinguish application-level failures from AI response-quality failures, and how do you calibrate an LLM-as-a-judge against domain experts instead of relying on self-reported confidence?

47. What hallucination metrics (e.g., context groundedness, faithfulness, Precision@K) and evaluation datasets do you use to gate production deployments?

48. Describe a traditional ML classification project (e.g., fraud detection): how did you handle feature engineering, class imbalance, data leakage, model selection, explainability (SHAP), and drift monitoring?

49. For an AI defect-detection agent acting as a first layer before manual review, how do you prioritize precision versus recall, and would you choose F1 or F2 as a single primary metric?

50. Why did you choose LangGraph over other frameworks such as LangChain, LlamaIndex, Amazon Bedrock Agents, CrewAI, or AutoGen?

51. How is your RAG pipeline implemented (chunking, embeddings, Amazon OpenSearch hybrid search, metadata filtering, re-ranking) and exposed as a tool in your agentic workflow?

52. How does tool calling work under the hood between the LLM and the LangGraph runtime (tool selection vs. execution)?

53. What experience or certifications do you have with Anthropic Claude models and APIs?

54. Why did you choose the Amazon Bedrock Converse API over the traditional Invoke API, and how did you configure its inputs and streaming?

55. How do you configure and tune LLM parameters such as temperature and max_tokens across different tasks (tool selection, conversational Q&A, complex summarization)?

56. How did you integrate MCP tool discovery and schemas with the Amazon Bedrock Converse API?

57. Explain how your RAG architecture works end-to-end (chunking, Amazon Titan embeddings, OpenSearch indexing, hybrid search, re-ranking, and system instructions).

58. Did you use Amazon Bedrock AgentCore or classic Amazon Bedrock in your project?

59. Which Amazon Bedrock capabilities (e.g., Runtime, tool calling, Knowledge Bases, Guardrails) have you worked with?

60. How do you manage upgrading or switching to a new LLM model while adapting prompts and preventing evaluation regressions?

61. Which Anthropic Claude models (e.g., Haiku vs. Sonnet) did you use and how did you assign tasks between them?

62. Describe an AI/RAG application you built in your current role, including who the primary users were, how widely or frequently it was used, and what business impact it delivered.

63. How did you evaluate your RAG/LLM application across retrieval accuracy, response quality (e.g., BLEU, ROUGE, test question sets), and pipeline performance, and what limitations did you discover with automated evaluation metrics?

64. Which AI tools do you use regularly in your development workflow, when do they produce incorrect or outdated suggestions, and how do you verify and validate their outputs?

65. Give a specific example where your LLM/RAG system produced a plausible-looking but factually incorrect output, how you detected it, and what improvements you made (e.g., extraction, prompting, traceability, validation checks).

66. What workflow do you expect AI agents to handle autonomously within the next two years, and which decisions will still require human-in-the-loop oversight and why?

67. Walk through an agentic AI solution you built in your current role, covering the orchestration framework (LangGraph), LLM (Claude on Bedrock), retrieval (OpenSearch), MCP integration, your responsibilities, and human-in-the-loop validation.

68. What do your day-to-day technical responsibilities look like on your current GenAI projects (agentic workflows, MCP integration, retrieval tuning, FastAPI services, testing/evaluation, and production log debugging)?

69. What was your individual contribution to building the knowledge retrieval agent and transaction review agent compared to the rest of your team?

70. Trace how an AI agent converts a natural language user request (e.g., retrieving the latest 10 transactions) into a structured tool call, validates parameters with Pydantic, enforces authenticated customer identity from the backend security context, and calls the backend REST API via MCP.

71. Explain the end-to-end architecture of a production RAG system, from data ingestion, preprocessing/chunking, embeddings, and vector indexing (e.g., Azure AI Search) to hybrid retrieval/re-ranking, LLM generation with citations, guardrails, and evaluation (Ragas/DeepEval).

72. What evaluation metrics do you use to measure retrieval quality in a RAG pipeline (e.g., Precision@K, Recall@K, MRR, NDCG@K, Hit Rate@K), and what does each metric measure?

73. What is groundedness in RAG evaluation, and how do you measure it (e.g., using an LLM-as-a-judge claim-verification approach)?

74. Give a concrete example contrasting a grounded response and an ungrounded response based on a retrieved clinical document.

75. How is groundedness related to, yet distinct from, hallucination?

76. How do you design multi-layered memory for an enterprise AI agent (e.g., a payroll copilot), covering short-term working state and checkpointing (MessagesState, PostgresSaver, interrupt), long-term cross-session memory (Store, namespaces, semantic search), multi-agent context isolation, and PII/compliance governance?

77. Compare LangGraph, CrewAI, and AutoGen for multi-agent orchestration, and explain which framework you would choose and why for enterprise workflows requiring deterministic control, human-in-the-loop approvals, and auditability.

78. How do you identify MCP server boundaries from workflows, enforce database/API security and typed contracts (e.g., FastMCP, MCP Toolbox with parameterized SQL, least-privilege auth, bounded outputs), and evaluate MCP tools both individually and via LangSmith/LangFuse traces?

79. How would you design and manage multi-layer agent memory (short-term state/checkpointing, long-term semantic memory with namespaces, multi-agent shared vs. private working memory, and PII/compliance governance) for an enterprise copilot?

80. How do LangGraph, CrewAI, and AutoGen compare for multi-agent orchestration, and why would you choose LangGraph for enterprise workflows requiring approvals and auditability?

81. How did you identify, design, secure (e.g., parameterized SQL via MCP toolbox, least privilege, bounded outputs), and evaluate MCP (Model Context Protocol) servers for enterprise agent workflows?

82. Walk through a major AI project you worked on (such as LLM assistant tool-calling workflows, RAG retrieval, and inference optimization) and its measurable impact.

83. How do you use AI coding assistants and agentic workflows (plan mode, code generation, automated code/security review, and test generation) to improve engineering productivity?

84. Do you use Claude Code or similar AI coding extensions, and what is your end-to-end workflow from planning and code generation to automated code/security review and PR review?

85. What are the primary risks in AI and multi-agentic systems (such as trust, grounding, and traceability), and how do you distinguish between inherent risk and residual risk?

86. What concrete technical controls have you implemented for hallucination/grounding checks, structured output validation (e.g., Pydantic), access control (JWT/OAuth), agentic workflow constraints, human-in-the-loop thresholds, and auditability (e.g., LangSmith)?

87. Which AI governance and security frameworks (such as NIST AI RMF 1.0 and its core functions, CHAI for healthcare, and OWASP Top 10 for LLM Applications) have you used, and what risk/safety categories do you validate?

88. What are the key risks in multimodal AI pipelines (such as risk propagation from upstream extraction models to downstream LLMs, cross-modal data leakage, and model inconsistency)?

89. Describe your experience in AI innovation and workflow automation—such as automating structured document generation using knowledge graphs and few-shot agents, and extracting data from complex nested documents using computer vision and chunking.

90. What failure modes and risks (such as false positives/negatives, outliers, data distribution shifts, hallucinations, and out-of-distribution inputs) occur in ML and GenAI systems, and how do they relate to risk management?

91. What experience do you have with AI coding assistants (Copilot) and MCP (Model Context Protocol), and what AI tools did you use in your projects?

92. How do you stay current with rapidly evolving AI/LLM frameworks like LangChain and LangGraph, and how do you validate new retrieval techniques (chunking, metadata filtering, re-ranking) against a golden dataset?

93. What hands-on experience with vector databases and enterprise RAG pipeline evaluation/tuning would you highlight as a core strength?

94. How have you used RAG to reduce hallucinations and generate context-specific answers, and which embedding models, vector databases, LLMs, and orchestration frameworks did you use?

95. What internal data sources did you ingest into your healthcare RAG pipeline, and how did you ensure the LLM answered from internal knowledge rather than pre-trained knowledge?

96. How did you classify documents during ingestion (rule-based/metadata vs. NLP/LLM classification) and apply metadata filtering alongside semantic similarity search at retrieval time?

97. What chunking strategy, chunk size, and overlap did you use for policy PDFs (e.g., recursive character splitting with LangChain), and how did you preserve document and page references?

98. Walk through the end-to-end RAG flow from chunk embedding generation and Pinecone vector storage to query embedding, similarity retrieval, and GPT-4 response generation.

99. How do you optimize a vector database index for large document volumes (e.g., Flat vs. IVF indexes, tuning efSearch, efConstruction, and nprobe, cosine similarity normalization, and metadata filtering)?

100. How do you implement guardrails across input, retrieval, system prompt, and output levels to prevent hallucinations and enforce model boundaries?

101. How does your two-stage retrieval and re-ranking pipeline work (e.g., retrieving top 20 chunks and re-ranking down to top 3-5), and how does it improve answer consistency and accuracy?

102. What is your experience using LangChain and LangGraph to connect prompts, retrievers, and vector databases in multi-step LLM workflows?

103. How is Recall@K (e.g., Recall@10) defined and calculated when evaluating RAG retrieval?

104. What chunking strategy did you choose for your RAG documents (e.g., bucket-level vs. sliding window vs. recursive chunking) and why?

105. How did you benchmark and select the optimal chunk size and overlap (e.g., comparing 128, 256, and 512 tokens on a curated evaluation set)?

106. How does your hybrid retrieval combine sparse (BM25) and dense (vector embedding) search, and why did you use both for banking documents?

107. How did you create your ground-truth evaluation dataset with domain experts, and how did you balance retrieval recall (e.g., 0.64 vs. 0.80) against latency?

108. Explain the difference between bi-encoder retrieval and cross-encoder re-ranking in a RAG pipeline.

109. What caused hallucinations in your RAG system, and what techniques (hybrid retrieval, semantic chunking, prompt tuning, citation/response validation) did you use to mitigate them?

110. What is the difference between LangChain and LangGraph, and when should each be used?

111. How does conditional routing work in LangGraph (for example, validating a generated answer and routing low-confidence/invalid outputs to human-in-the-loop review)?

112. What metrics do you use to evaluate a RAG system across retrieval quality, answer quality (groundedness, faithfulness, completeness), and reliability?

113. How did you use LangChain versus LangGraph in your AI workflows, and why did you use both?

114. Explain PEFT, LoRA, and QLoRA, and when you would choose LoRA versus QLoRA for fine-tuning an LLM.

115. How does a ReAct (Reasoning and Acting) agent loop work, and how do you guard against runaway iterations (e.g., retry thresholds)?

116. How have you improved model prediction accuracy through feature engineering and hyperparameter tuning (e.g., using Optuna)?

117. Why did you choose Qdrant over Azure AI Search as your vector database?

118. Explain how Retrieval-Augmented Generation (RAG) works end-to-end—including chunking, embeddings, vector storage, retrieval, re-ranking (e.g., FlashRank), and generation—and why you would choose RAG over fine-tuning.

119. Explain a GenAI or multi-agentic project you built, including the use case, the LLM models used (e.g., GPT-4o, GPT-5.4, and mini variants), and your role in architecture and RAG integration.

120. Have you performed hyperparameter tuning to improve model prediction accuracy, and how did you do it (e.g., using Optuna)?

121. Why did you select Qdrant as your vector database over Azure AI Search?

122. What is RAG (Retrieval-Augmented Generation) and how does the end-to-end flow work (ingestion, chunking, embedding, vector storage, retrieval, re-ranking with FlashRank, and generation)?

123. Have you used Anthropic Claude and its human-in-the-loop approval workflows?

124. What RAG parameters do you use (chunk size, overlap, top-k, similarity threshold, re-ranking, and context window) and how do you tune them?

125. What similarity threshold, embedding dimensions, and vector similarity metric (e.g., cosine similarity) do you use for 50-page benefit documents?

126. How do you reduce and evaluate hallucinations in LLM-generated call summaries (e.g., human review, faithfulness, semantic similarity, entity validation, and grounding)?

127. How would you design a post-generation claim verification layer for LLM summaries (decomposing claims, matching evidence in the transcript via semantic similarity, and verifying support or contradiction with an NLI model)?

128. How do you check document quality before RAG ingestion and prevent the LLM from making assumptions or hallucinating when retrieved context is missing?

129. Do you have experience with Model Context Protocol (MCP), and how did you use MCP servers and clients to standardize tool discovery and execution for AI agents?

130. What foundation models have you worked with (e.g., Amazon Nova on AWS Bedrock, OpenAI GPT, Anthropic Claude, Google Gemini), and for which tasks do you use them?

131. Which LLM would you choose for a contact center AI assistant (comparing GPT-4o, Claude Sonnet, Gemini on Vertex AI, and Azure OpenAI) and why?

132. How would you prevent and reduce hallucinations in an enterprise AI assistant (especially when reporting operational metrics)?

133. Walk through the offline indexing and online retrieval, re-ranking, and generation stages of a practical RAG pipeline over thousands of documents.

134. Have you built agentic AI workflows in production (e.g., using LangGraph, LangChain, and tool calling), and what use cases did they solve?

135. Which evaluation frameworks and metrics do you use to monitor LLM and RAG quality (context precision, context recall, faithfulness, answer relevancy, correctness, hallucination rate, latency, and token usage)?

136. How do you create and structure an evaluation dataset (question, expected answer, and relevant source documents/chunks) for testing a RAG pipeline?

137. Explain your customer churn prediction and subscription-support use case (data collection, Python/PySpark integration, and breaking down the solution).

138. Why did you choose a RAG-based system and which classification/evaluation metrics (accuracy, precision, recall, F1 score) did you check?

139. What is RAG (Retrieval-Augmented Generation), how does it reduce hallucinations, and how did you implement it with LangChain, LangGraph, and GPT-4 for your telecom chatbot?

140. What are the end-to-end steps of a RAG pipeline (data ingestion, cleaning/preprocessing, chunking, embedding generation, vector/metadata storage in Azure AI services, and querying)?

141. How did you measure and evaluate store-level demand forecasting performance (e.g., using MAPE across 300+ stores and benchmarking LightGBM against the rule-based system and Prophet baseline)?

142. Why did LightGBM outperform the rule-based forecasting approach, and how did the business view the 24% MAPE result and ongoing model monitoring?

143. How did you create and use an evaluation dataset (400 real-world questions with expected answers and source documents) to catch regressions before releasing RAG prompt or embedding changes?

144. How does the end-to-end query, Azure AI Search retrieval, grounded GPT response generation, and citation return work when an employee asks a question?

145. What chunking strategy, chunk size, token overlap, and metadata attachment did you use for internal policy documents, and how did you choose those token sizes?

146. Did you measure chunk size in characters or tokens, and how did you combine semantic document boundaries with token limits?

147. How did you mitigate LLM hallucinations across retrieval tuning, prompt grounding, decoding parameters, and evaluation?

148. What is the difference between temperature and top_p, what values did you use for the internal policy assistant, and do they eliminate hallucinations on their own?

149. Explain your Blue Cross Blue Shield pre-submission claims risk reduction model (problem, features, XGBoost binary classification, risk threshold for manual review, and precision/recall evaluation).

150. How did you measure and evaluate your store-level demand forecasting model (WAPE), and how did LightGBM compare against the rule-based approach and Prophet baseline?

151. What was the previous rule-based forecasting approach, and why did you replace it with LightGBM?

152. How did you create and use an evaluation dataset (400 real-world questions) to test your RAG assistant before releasing prompt or embedding changes to production?

153. How does query-time retrieval and answer generation work in your RAG support assistant, and which vector search service (Azure AI Search) did you use?

154. What chunking strategy, chunk size, and overlap did you use for policy documents, and why did you measure chunk size in tokens rather than characters?

155. How did you handle and reduce hallucinations across retrieval, prompting, and LLM parameter tuning in your RAG system?

156. What is the difference between temperature and top-p, what values did you configure for an enterprise policy assistant, and can they eliminate hallucinations?

157. Walk through your pre-submission healthcare claims risk prediction model at Blue Cross Blue Shield—what features, classification model (XGBoost), risk thresholding, and evaluation metrics (precision/recall) did you use?

158. What chunking strategy, token size, and overlap did you use for clinical documents, and why did you prefer semantic/hybrid chunking over fixed-size chunking?

159. How did your RAG pipeline ingest documents from multiple sources and evaluate the top retrieved chunks?

160. How did you implement input and output guardrails (e.g., using Guardrails AI) for PII and blocked words?

161. Walk through your end-to-end credit risk prediction ML pipeline at FNBO—data sources, model choices (logistic regression, random forest), evaluation metrics (precision, recall), API serving, and drift monitoring.

162. What is flawed in evaluation.py (why does it report 100% accuracy despite wrong refund amounts), and how should you evaluate both refund execution details and customer-facing responses?

163. In the refund failure incident, is the root cause AI intent classification or backend refund execution?

164. What evaluation metrics did you use for your RAG chatbot (e.g., precision, recall, F1 score)?

165. What are the pros and cons of delimiter-based chunking versus recursive character/semantic chunking (RecursiveCharacterTextSplitter), and how do you preserve context across chunk boundaries?

166. What is the trade-off between smaller chunks and larger chunks in RAG retrieval (precision vs. context vs. embedding and storage overhead)?

167. Walk through your online RAG retrieval and prompt construction flow (query embedding, vector similarity search, top-k retrieval, and LLM generation).

168. What are the main risks in an enterprise RAG chatbot (hallucinations, prompt injection, data leakage), and how do you mitigate them (instruction hierarchy, context isolation, RBAC, PII masking, grounding)?

169. How do you handle unsafe or harmful LLM outputs using input and output guardrails?

170. How can you enhance a clinical RAG system with multiple knowledge sources and dynamic tool/API routing based on user intent?

171. How do you diagnose and fix failures in a RAG system across retrieval (hybrid search, re-ranking, semantic chunking) and generation?

172. What re-ranking and filtering approaches can you use in RAG (cross-encoder like BGE reranker vs. LLM-based re-ranking, metadata filtering, similarity thresholds), and what are their latency/cost trade-offs?

173. How does Maximal Marginal Relevance (MMR) work, and how does it differ from standard top-k cosine similarity search?

174. If you already have 10 million vectors indexed (e.g., IVF or HNSW) and receive 1 million new documents from a different domain, do you need to rebuild the index or can you append incrementally?

175. How do you manage conversation history, state, and context window limits in long-running multi-agent workflows (e.g., LangGraph summarization nodes, external tool-output storage, recursion limits, and checkpointing)?

176. What is the difference between context compaction and summarization, and how do you implement compaction in LangGraph (e.g., removing older messages after summarizing)?

177. Explain how LoRA and QLoRA work for fine-tuning LLMs (e.g., Llama 3.1) and how 4-bit quantization reduces GPU memory requirements.

178. How do you enable communication and state passing between heterogeneous agent frameworks (e.g., LangGraph orchestrator invoking an AutoGen agent via FastAPI/adapter, Pydantic schemas, or Agent-to-Agent protocol)?

179. What frameworks and metrics (e.g., RAGAS, recall@K, precision@K, MRR, faithfulness, answer relevancy, and custom domain metrics like clinical fact coverage) do you use to evaluate RAG and hallucinations?

180. What is your experience with generative AI and LLMs, and how do you validate AI-generated outputs before using them for business recommendations?

181. Can you share a specific example from your current assignment where you used an LLM (such as Claude) for research, data extraction, or Python/SQL code generation, and how you verified the assumptions and outputs?

182. How did you design your custom prior authorization review skill and folder-based workspace (inbox, medical policy library, test scenarios, and audit log) to guide Claude through the workflow?

183. How do you separate AI interpretation from deterministic validation in your prior authorization system, and what checks does your Python validation layer perform on the LLM's structured JSON output?

184. Where and why is human-in-the-loop (clinician/nurse) verification required in your AI prior authorization workflow?

185. How did you evaluate the prior authorization AI system, including synthetic dataset composition, ground truth scoring, classification accuracy, urgent case detection, and latency?

186. What guardrails, security controls, and compliance validations (such as prompt injection detection, secrets protection, evidence-based citation constraints, and JSON schema validation) would you implement for this healthcare AI system?

187. How did you design the conversational chatbot and multi-agent workflow in the GradPath academic planning project to answer student queries about courses, credits, and prerequisites?

188. How did you learn and implement multi-agent AI workflows with Google ADK, and how did you integrate LLM-based reasoning with deterministic business rules to ensure academically valid recommendations?

189. Explain the architecture and implementation of your RAG-based Delaware Child Support Policy Assistant using Amazon Bedrock Knowledge Bases, Titan embeddings, and S3 vector search.

190. What AI engineering concepts (such as embeddings, semantic retrieval, prompt engineering, context management, and agent orchestration) were most challenging when transitioning from traditional backend development?

191. Walk through your GenAI-powered fraud investigation assistant project: what manual problem did it solve, and how did you use Python, LangChain, LangGraph, and RAG architecture?

192. What ML/GenAI frameworks, embedding models, and vector databases did you use in the investigation assistant, and how were PyTorch and Transformers used for transaction narrative analysis?

193. What is MCP (Model Context Protocol), what advantages does it provide over separate tool integrations, and which libraries (such as FastMCP and LangChain MCP adapters) did you use to connect MCP tools with LangChain and LangGraph?

194. What are LoRA and PEFT, and how does LoRA fine-tune a pre-trained LLM without updating all model weights?

195. Which LLM and AI coding tools (such as Claude, ChatGPT, and GitHub Copilot) do you use in your workflow?

196. Why did the offline evaluation (`eval.py` / `eval_results`) report consistently strong scores for six weeks despite negative customer feedback in `feedback.csv`, and how should the evaluation be extended beyond checking only the final outcome?

197. What are LLMs, Transformers, tokenization, vectorization, embeddings, vector databases, prompting, and LLM evaluations? (Topics reported in the post-interview debrief as asked by the interviewer.)

198. What are AI agents, MCP (Model Context Protocol), LangChain, and LangGraph? (Topics reported in the post-interview debrief as asked by the interviewer.)

199. How have you integrated LLM-based security agents into vulnerability research and secure code review workflows (e.g., identifying unsafe data flows, memory safety issues, and authorization flaws)?

200. How did you design and implement a custom RAG pipeline, including converting API data into structured JSON via prompting/few-shot examples and storing text with interlinked embeddings for hybrid search?

201. How do you evaluate and select classification models (e.g., starting with logistic regression as a baseline versus Random Forest or XGBoost), and which metrics do you prioritize?

202. What is the difference between bagging and boosting in ensemble learning?

203. Which machine learning models offer the best interpretability and why?

204. What is the difference between supervised and unsupervised learning, and how do you solve problems without a labeled target variable (e.g., clustering, Isolation Forest for anomaly detection, or deriving rule-based targets)?

205. What is the difference between overfitting and underfitting, and what techniques do you use to mitigate each (e.g., L1 vs. L2 regularization, early stopping, feature selection, model complexity, ensembles, and adding data)?

206. What is feature engineering, and when should it be performed manually versus automated?

207. Why is accuracy alone insufficient for imbalanced classification problems, and how do confusion matrices, precision, recall, F1 score, PR-AUC, and ROC-AUC address this?

208. How do Transformers improve over RNNs and LSTMs, and how does the self-attention mechanism work?

209. Explain backpropagation in neural networks and how loss, gradients, and optimizers update weights and biases.

210. What is the difference between transfer learning and fine-tuning?

211. How do you enforce structured JSON outputs from an LLM (e.g., using Pydantic models and lowering temperature)?

212. What is few-shot prompting and how does it help an LLM handle edge cases?

213. What do temperature and top_p control in LLM generation, and does lowering them make outputs completely deterministic?

214. What is RAG (Retrieval-Augmented Generation), when should you choose RAG over fine-tuning, and does RAG modify model weights?

215. Explain the ingestion and retrieval pipeline of a RAG system and how semantic search works under the hood (embeddings, KNN/ANN, and cosine similarity).

216. What is LoRA (Low-Rank Adaptation) fine-tuning and what are its main advantages?

217. What are tokens and what is the context window in an LLM?

218. Compare semantic search, keyword search (BM25), and hybrid search, and explain when each is preferred (e.g., acronyms and policy IDs vs. semantic meaning).

219. What is re-ranking in a RAG pipeline and how does it improve upon initial embedding-based retrieval?

220. How do you choose and tune document chunking strategies (e.g., semantic chunking, RecursiveCharacterTextSplitter, chunk size, and overlap via A/B testing)?

221. How do you architect a multi-agent workflow using LangGraph (supervisor routing, specialized sub-agents, MCP integration, and PostgreSQL/NoSQL state checkpointing)?

222. What is MCP (Model Context Protocol), and how does it standardize external tool discovery and authentication (such as OAuth) for AI agents?

223. What is the difference between short-term memory and long-term memory in AI agents?

224. When should you use multiple specialized agents instead of a single agent?

225. How do you evaluate a RAG/LLM system before deployment (golden datasets, Precision@K, Recall@K, re-ranking metrics, answer relevancy, faithfulness, groundedness, correctness, completeness, LLM-as-a-judge, and RAGAS vs. tracing tools)?

226. What are GenAI guardrails and how do you implement input-level, output-level, prompt isolation, and content safety controls to prevent prompt injection and data leakage?

227. Can a traditional ML model invoke tool calls on its own, or only be invoked as a tool?

228. How do you detect, measure, and mitigate LLM hallucinations and citation mismatches (e.g., temperature control, groundedness/faithfulness metrics, system prompt restrictions, and Pydantic citation validation)?

229. What are LLM-powered workflows, and how do they execute tasks end-to-end (intent understanding, task planning, tool calling, data processing, validation/retries, and summarization)?

230. How did you improve candidate retrieval recall by 29% in a recommendation system (using a two-tower neural network, FAISS HNSW indexing, embedding pre-computation, and candidate filtering)?

231. Explain how your two-tower embedding generation and retrieval architecture works (user tower behavioral features vs. item tower content features, positive/negative interaction training pairs, FAISS HNSW storage, and continuous refreshes).

232. What were the limitations of the prior ANN retrieval setup, and how is Recall@K calculated to measure the improvement from 70% to 90%?

233. What is FAISS (Facebook AI Similarity Search) and how did you use it as your primary distributed vector index?

234. Which cloud LLM are you using (e.g., Anthropic or a newer model), and are you implementing an agentic workflow or standard prompting?

235. Walk through the business problem, end-to-end RAG architecture (ingestion, embeddings, LangChain, GPT-3.5 Turbo), and your specific responsibilities in your legal document intelligence project.

236. What chunking strategy, chunk size, overlap, and metadata did you use to split legal documents in your RAG pipeline, and why?

237. What separators did you configure in RecursiveCharacterTextSplitter, and why is recursive chunking preferred over fixed-size chunking for preserving legal context?

238. How did you handle cross-references between legal clauses or sections (e.g., Section 7.1 referencing Section 4.2) during RAG retrieval?

239. Which document structures (e.g., complex tables, nested clauses, multi-page clauses) broke standard recursive chunking, and how did you adapt your chunking strategy?

240. What retrieval and generation failures did you encounter in your RAG pipeline, and how did you evaluate and diagnose them using Precision@K, Recall@K, and MRR?

241. Why was vector search alone insufficient for complex legal queries, how did you use Neo4j / GraphRAG to model document, contract, and clause relationships, and what was your role?

242. What types of legal domain questions (e.g., termination conditions, cross-references, compliance checks) was the RAG assistant designed to answer?

243. How did you combine user feedback, retrieval metrics (Precision@K, Recall@K, MRR, NDCG@K), and LLM evaluation metrics (faithfulness, answer relevance, context precision, context recall, answer correctness) to improve the RAG system?

244. What ongoing optimizations are you applying across ingestion, chunking, metadata filtering, re-ranking, and generation to improve RAG accuracy?

245. In a B2B entity-resolution pipeline, how would you integrate an LLM to determine whether two records represent the same organization, and what structured output would you return?

246. How would you design an LLM-based customer feedback classification pipeline for overlapping categories (e.g., billing vs. activation), progressing from zero-shot to few-shot prompting with priority rules and structured JSON output?

247. When would you transition from prompt engineering to supervised fine-tuning for feedback classification, and how would you generate, validate, and split labeled datasets without conversation leakage?

248. How do you increase precision and reduce false positives when classification categories overlap (e.g., confusion matrix analysis, hard negative examples, calibrated confidence thresholds, and human review routing)?

249. Have you deployed an LLM-as-a-judge framework in production, and how would you structure the judge's inputs and criteria to evaluate classification predictions or LLM responses?

250. What is your experience with model optimization and supervised fine-tuning using LoRA, including preparing instruction-response pairs with hard negatives and evaluating against a baseline using precision and recall?

251. What customer engagement, recency, marketing touchpoint, and historical conversion features did you engineer for your marketing attribution and customer behavior models?

252. How did you build NLP and LLM-based solutions (using BERT and LLMs) to process healthcare customer support call transcripts, identify customer intent, sentiment, and issue type, and summarize conversations?

253. How did you build and evaluate a PyTorch-based model to predict sepsis risk in patient data, and why did you prioritize recall in this healthcare setting?

254. Explain how a decision tree works for classification and prediction, using a healthcare example.

255. What is data leakage, and how do you detect and prevent it when building a predictive healthcare model such as sepsis prediction?

256. Explain linear regression with an example, and how does it differ from logistic regression?

257. Walk through your ML, NLP, and GenAI project experience at Optum (including LightGBM, SVM, Gradient Boosting, BERT, BioBERT, ClinicalBERT, LangChain agent workflows, XGBoost on SageMaker, and MONAI/DICOM medical imaging).

258. Explain the bias-variance tradeoff.

259. What is cross-validation (e.g., k-fold cross-validation), and how did you use it to evaluate overfitting in your project?

260. Explain regularization techniques such as Lasso, Ridge, and Elastic Net, as well as optimization methods like Sequential Least Squares Programming (SLSQP).

261. How would you build and evaluate a linear regression model to predict patient hospital length of stay, including handling outliers and correlated features?

262. How do you design an AI agent workflow safely—covering tool/API access, prompt design, guardrails, hallucination control with RAG, testing, human-in-the-loop approvals, and controlled autonomy?

263. Walk through your current data science role and end-to-end ML solutions at Amazon (demand forecasting, anomaly detection, feature engineering, and deployment).

264. Walk through one end-to-end machine learning model lifecycle from your experience (from data ingestion and EDA through feature engineering, modeling, evaluation, deployment, and monitoring).

265. Which time series forecasting algorithms did you experiment with for demand forecasting (e.g., ARIMA, SARIMA, exponential smoothing, XGBoost), and which gave the most reliable results?

266. Why did you move from ARIMA to SARIMA in your demand forecasting project, and how do the two models differ?

267. How did you perform hyperparameter tuning and validation for your models, and why can't you use standard k-fold cross-validation for time series data?

268. Tell me about your GenAI-powered legal intelligence system project at Walt Disney and your role in building the RAG workflow.

269. What data challenges did you encounter with unstructured legal documents (PDF, Word, and text files), and how did you preprocess and chunk them in Python?

270. Why did you need a RAG architecture and vector repository for Disney's legal documents instead of relying directly on a general-purpose LLM?

271. What recent improvements have you worked on for document parsing, chunking/overlap strategy, and retrieval quality in your RAG pipeline?

272. How did you use GPT-3.5 Turbo within the LangChain RAG workflow, and what was your role in prompt engineering and checking response grounding/relevance?

273. Why did you select XGBoost for your structured/tabular prediction use case?

274. How did you identify and engineer features for your component failure prediction model, and how did you evaluate its performance?

275. Which features were the strongest predictors in your XGBoost component failure model according to feature importance analysis, and why?

276. Tell me about how you used Azure Databricks to build and integrate the credit risk assessment solution at Byline Bank.

277. Which algorithm did you use for real-time fraud detection at Robinhood, what features did you engineer, and what was the business impact?

278. How did you handle class imbalance in your fraud detection problem, and why did you focus on precision, recall, and the confusion matrix instead of accuracy?

279. Tell me about your loan delinquency forecasting project at Wells Fargo, including how you evaluated and backtested the model.

280. How do you use AI coding assistants (such as Copilot) in your development workflow, and how does their effectiveness compare between greenfield development and debugging existing code?

281. Are you using AI solely as a coding assistant, or are you also building AI-powered features (such as RAG and MCP) and integrating coding agents into your SDLC and Jira workflows?

282. Can you walk through your current multi-agent GenAI project architecture at Volkswagen, including how you use AWS Bedrock AgentCore, LangGraph, Strands SDK, and MCP?

283. How do you evaluate an agent (such as a PTO agent) across pre-production testing and post-production monitoring?

284. What retrieval evaluation metrics do you use (e.g., Precision@K, Recall@K, MRR, NDCG@K, Hit Rate@K), and what does each metric measure?

285. Beyond retrieval metrics, what end-to-end agent evaluation criteria (tool call accuracy, response correctness, groundedness, safety, latency) and post-production metrics do you track?

286. What are the risks of placing all validation, authorization, and policy-enforcement rules inside a single LLM prompt rather than enforcing them in separate architectural layers?

287. What did you personally build and own end-to-end in the Home Depot enterprise GenAI assistant project?

288. Can you walk through the end-to-end architecture of your enterprise RAG-based knowledge assistant (document ingestion, chunking, embeddings, hybrid retrieval, and LLM generation)?

289. How did you implement document preprocessing, recursive chunking, and chunk overlap in your RAG pipeline?

290. How did you determine the optimal chunk size and overlap for your RAG system?

291. Why did you use both Azure AI Search and FAISS in your retrieval architecture, and which one was deployed to production?

292. Did you implement the RAG ingestion and retrieval pipeline using custom code or existing open-source libraries?

293. What metadata fields did you attach to each chunk during document ingestion, and were they used primarily for access control (RBAC) or also for search and filtering?

294. Why did you later shift from Azure AI Search to FAISS (e.g., cost efficiency and vector search), and how did you prevent hallucinations and enforce guardrails in your RAG system?

295. Who are the end users of your clinical intelligence RAG platform at Vertica Health, and does the system make final medical diagnoses or support diagnosis verification and clinical evidence retrieval?

296. What were your specific responsibilities in building the clinical RAG backend, and how did you resolve retrieval accuracy challenges across patient encounters (e.g., patient-level filtering, encounter-based retrieval, and FHIR validation)?

297. Was your clinical RAG system a simple direct RAG pipeline, or did you implement multi-agent orchestration (e.g., using LangGraph) on top of FAISS?

298. How do you preprocess clinical text and scanned PDFs/images, generate embeddings (including OCR and CLIP), and configure FAISS (e.g., IndexFlatIP with normalized embeddings for cosine similarity)?

299. What top_k value did you set for vector retrieval in FAISS, and did you later adjust it (e.g., retrieving 15 chunks and re-ranking) to balance evidence coverage and token usage?

300. Walk through your GenAI background and the end-to-end technical architecture of your Enterprise AI Knowledge Assistant using Amazon Bedrock (Claude), LangChain, Amazon OpenSearch hybrid search, metadata filtering, re-ranking, and Bedrock Agents.

301. How did you evaluate and compare LLMs (such as Anthropic Claude vs. Amazon Titan) for your banking RAG pipeline, and what evaluation criteria and test dataset did you use?

302. Describe your previous GenAI and NLP experience building a healthcare knowledge assistant with Azure OpenAI, LangChain, and Azure AI Search, as well as Hugging Face models for text classification, intent detection, and information extraction.

303. Tell me about your current role and generative AI work at Becton Dickinson (BD) involving healthcare data, infusion device models, and context-based insights.

304. Have you built an MCP (Model Context Protocol) tool server in Python, and how did you define tools, JSON schemas, and security controls (authentication scopes, input validation, argument sanitization, and timeout handling)?

305. Which MCP transport mechanisms (stdio, SSE, HTTP, streamable HTTP) did you use for local and remote MCP servers?

306. When should you choose a standard RAG pipeline versus an agentic AI workflow?

307. How do BM25 sparse keyword retrieval (in OpenSearch) and dense vector embeddings (in PostgreSQL pgvector) differ regarding vector dimensions, and how do you combine them with a re-ranker?

308. How does semantic search work using embeddings and cosine similarity compared to exact keyword matching?

309. How do you manage chunking token sizes (500–800 tokens with overlap), context window optimization, and token consumption monitoring with LangSmith?

310. Walk through your end-to-end RAG document ingestion and query retrieval pipeline (from PDF/JSON extraction and chunking to pgvector storage and cosine similarity search), and explain why RAG is needed when an LLM already has pre-trained knowledge.

311. How do you decide which LLM model to use (e.g., Gemini 2.5 Flash vs. Gemini 2.5 Pro) based on task complexity, data size, and modality?

312. How do you implement Responsible AI principles (fairness, transparency, privacy/RBAC, hallucination mitigation, and human-in-the-loop review) in your GenAI solution?

313. When you mask or redact sensitive patient data before sending it to an LLM, how do you ensure the LLM still has the clinical context needed to make accurate decisions?

314. How does vector/semantic search in a RAG system compare to keyword search in a traditional RDBMS, and what chunking strategies (fixed-size, recursive character, semantic, sentence-based) can you use?

315. Is an LLM required to build the ingestion, chunking, and vector indexing layer of a RAG system, or only during the query-answering stage?

316. How do you implement a multi-step workflow with human-in-the-loop checkpoints in LangGraph (defining workflow state, nodes, conditional routing, compiling, and checkpointing), and what alternatives to LangGraph exist?

317. How do you evaluate a RAG and agentic chatbot in production (metrics such as hallucination rate, faithfulness, relevancy, context precision/recall, structured output validity, P95 latency, LLM-as-a-judge, and end-to-end trace IDs)?

318. Describe your GenAI cybersecurity project at Cisco (building a RAG assistant for security alerts and vulnerability remediation) and how you evaluated its accuracy, relevance, hallucinations, latency, and security.

319. How do you review large diffs (e.g., 500 lines) generated by AI coding assistants like Copilot or Claude Code and enforce repository engineering standards?

320. How do memory states, nodes, edges, conditional edges, and checkpoints work in LangGraph to manage state and communication in multi-step agent workflows?

321. Have you built systems using multiple LLMs, and how does a model router decide which model should handle a given request?

322. What is a token in LLMs, how do tokenizers split text, and how do tokens relate to LLM pricing and usage?

323. What are embeddings, and how are they used in vector spaces and attention layers to capture word relationships and context?

324. What techniques can be used to mitigate LLM hallucinations (such as grounding/RAG, prompt constraints, and temperature control)?

325. What tools or libraries (such as Opik) have you used to evaluate LLM models?

326. Walk through your current fraud detection and risk prediction ML project, including data preparation, modeling (XGBoost), and evaluation metrics.

327. Have you worked with LLM-based applications, and what is the difference between RAG and AI agents?

328. Why did you choose RAG over fine-tuning for your financial domain use case, and when is fine-tuning more appropriate?

329. Walk through your insurance claims fraud detection and risk prediction project, including ingestion, feature engineering, modeling (XGBoost/LightGBM), imbalance handling, evaluation metrics, and deployment.

330. What was the core business objective of your insurance claims fraud detection and risk prediction project?

331. What features and input data did you use for the claims fraud detection and risk scoring model?

332. Why do you use time-based validation instead of random splitting for claims fraud modeling, and what leading indicators do you monitor when ground-truth labels are delayed?

333. Describe your current RAG-based GenAI application at Credit Union, including embeddings, vector databases (Chroma vs. FAISS), and LLM integration via AWS Bedrock.

334. Describe your current senior ML engineer work building agentic RAG and multi-agent systems on Google Cloud using Google ADK, Vertex AI, Gemini, and Vertex AI Vector Search.

335. Walk through a recent production deployment of a multi-agent RAG scientific research knowledge system, covering the business problem, agent roles, ingestion pipeline, and team collaboration.

336. How do you design an incremental ingestion and vector index update pipeline using timestamps and document hashes, along with freshness-based ranking, without rebuilding the entire vector index?

337. How do the coordinator, retrieval, analytical, and validation agents interact and pass structured outputs in your multi-agent RAG system?

338. How does MCP tool execution work in your agent architecture (tool schema discovery, FastMCP/Pydantic MCP server, timeouts, rate limits, bounded retries, and logging)?

339. How do you evaluate RAG retrieval quality and answer groundedness/faithfulness (including Recall@5, Precision@5, MRR, LLM-as-a-judge, weighted Cohen's kappa, and Spearman correlation)?

340. Walk through a recent GenAI or multi-agent RAG project you deployed, including the business problem, agent architecture, and technology stack (Google ADK, Gemini, Vertex AI Vector Search).

341. How do you design an incremental ingestion pipeline with document hashing and freshness-based ranking so you can update a vector index without rebuilding it from scratch?

342. How do you test incremental ingestion, document hash changes, embedding updates, and retrieval results in a sandbox environment?

343. How does the coordinator agent orchestrate intent classification, retrieval, analysis, and response validation across specialized agents in your multi-agent system?

344. How do you prevent infinite loops and manage session state, retry limits, and exit conditions in long-running agentic workflows?

345. How do you deterministically verify task completion in an agentic workflow so the system does not mark a task complete when the LLM generates an answer without retrieved evidence?

346. How do you integrate and expose retrieval functions using MCP (Model Context Protocol) / FastMCP, and how do you ensure tool reliability with timeouts, rate limits, and bounded retries?

347. How do you evaluate retrieval quality, groundedness, and faithfulness in your RAG system (e.g., Recall@5, Precision@5, MRR, claim-level LLM-as-a-judge, weighted Cohen's kappa, and Spearman correlation)?

348. Walk through a recent end-to-end ML project you worked on, from business problem and feature engineering to model selection (XGBoost, PyTorch autoencoders), deployment, and drift monitoring.

349. How did you approach building an anomaly detection model when you initially had very limited labeled examples?

350. Which evaluation metrics did you optimize for in claims anomaly detection (e.g., false positive rate, precision, recall), and how did you perform threshold tuning across different claim segments?

351. What is your experience with PyTorch and TensorFlow across both model development and inference pipeline optimization?

352. In an email classification system, when and why would you choose TF-IDF versus dense embeddings across different stages?

353. How would you evaluate the email classification system offline on the labeled dataset as well as in production?

354. If labeled data is limited and heavily imbalanced, which offline evaluation metrics would you prioritize (such as precision, recall, F1, balanced accuracy, and MCC), and why are both precision and recall critical for phishing detection?

355. Walk through your end-to-end RAG architecture for medical documents, from ingesting diverse formats (handwritten charts, PDFs, CSVs) and overlapping chunking to indexing (GraphRAG/PostgreSQL), semantic retrieval, and augmentation.

356. What has been the accuracy and business impact of your medical RAG solution, and how did you handle the remaining edge cases not covered by the LLM?

357. How do you design an AI agent's ReAct (reason-observe-act) loop, tool integration, observation validation loop, and memory?

358. How do you expose existing REST APIs as tools that an AI agent can invoke?

359. What is your experience with MCP (Model Context Protocol), and how did you build a centralized MCP server with tool metadata discovery for agents?

360. Which foundation model did you select on AWS Bedrock (e.g., Claude vs. Amazon Nova) and why?

361. Walk through your RAG query, retrieval, prompt-augmentation, re-ranking, and evaluation pipeline (using RAGAS, BLEU/ROUGE, precision/recall/F1, LLM-as-a-judge, and human-in-the-loop).

362. How do you implement citations and source traceability for medical documents in your RAG responses?

363. How do you evaluate and calculate hallucination rates in your RAG and agentic workflows using RAGAS and LLM-as-a-judge?

364. What is your experience using LLMs to automate security assessments and performing adversarial security testing on AI agents?

365. Explain direct versus indirect prompt injection attacks against LLMs and AI agents, and how do you mitigate them?

366. Have you used LLMs to automate security assessments, and what experience do you have securing or performing adversarial testing on LLM-based agents?

367. What is the difference between direct and indirect prompt injection attacks in LLMs and AI agents, and how do you mitigate them?

368. Describe the AI chatbot and testing agents you built (such as using the OpenAI API and Playwright), including how you handled conversation memory, prompt engineering, and automated validation.

369. How do you test AI and LLM features (such as chatbots), including prompt understanding, response accuracy and relevance, hallucinations, response consistency, and fallback handling?

370. How have you used AI coding assistants like GitHub Copilot in your QA workflow, and do they replace manual testing?

371. How do you use prompt engineering with AI tools (like Claude) to generate test cases and Playwright automation scripts from user stories and acceptance criteria, and how do you review and validate the generated output?

372. Which AI tools (such as Claude, GitHub Copilot, and ChatGPT) have you used for test case generation, how do you handle hallucinations or redundant test cases, and what negative scenarios did they help generate (for example, around authentication, source accounts, and currency)?

373. Did optimizing your RAG model's latency require compromising on relevance, and how did you modify the data splitting and retrieval logic to reduce latency while increasing accuracy?

374. How does your RAG system respond when there is insufficient supporting evidence in the retrieved context to verify an answer?

375. Walk through your end-to-end enterprise RAG pipeline architecture, from document parsing, chunking, and metadata/embedding storage to hybrid retrieval, re-ranking, and LLM generation.

376. What chunking strategies, chunk sizes and overlaps, embedding models, retrieval and re-ranking methods, vector databases, and evaluation frameworks do you use in your RAG pipeline?

377. Which primary and lightweight LLMs and embedding models do you use in your RAG pipeline (for example, GPT-4o, GPT-4o-mini, text-embedding-3-large, and text-embedding-3-small)?

378. How do you evaluate your RAG pipeline offline, including retrieval metrics (such as Recall@K, Precision@K, MRR, and NDCG) and RAGAS evaluation metrics (such as faithfulness, answer relevancy, context precision, and context recall) using a golden dataset?

379. How do you approach feature engineering, handling missing values with predictive imputation, and preventing data leakage in a fraud detection machine learning pipeline?

380. How would you design and evaluate a production RAG pipeline from document loading, cleaning, and chunking to vector indexing (such as HNSW or IVF in Amazon OpenSearch), hybrid retrieval, re-ranking, and evaluation metrics?

381. What experience do you have with Salesforce Agentforce and AI agents, including building service agents on top of CPQ and handling multi-agent orchestration and performance issues?

382. Have you used AI coding assistants such as Claude (for example, as a VS Code extension) in your development workflow?

383. What is RAG (Retrieval-Augmented Generation), and how are you using it in your current project?

384. Walk through your end-to-end RAG implementation, including document ingestion, text extraction, preprocessing, chunking, embeddings, and retrieval.

385. Which vector databases have you used to store embeddings, what chunk metadata do you store, and how do you index and perform similarity search (e.g., HNSW with cosine distance)?

386. How does keyword/BM25 search in a SQL database differ from semantic similarity search in a vector database?

387. How do you reduce hallucinations in a RAG pipeline and evaluate its performance (e.g., using RAGAS metrics like faithfulness and answer relevancy)?

388. Have you built AI agents for RAG applications, what tools do they use, and how do you orchestrate and expose them?

389. In a multi-agent code analysis and UI testing system, how do you use prompting and tool calling to guide an LLM agent on visual validation rules?

390. Have you used LangGraph, and how does it work for building stateful agent workflows?

391. What is the difference between LangChain and LangGraph, and when do you choose one over the other?

392. Have you used AI-assisted coding tools such as Cursor or Claude Code in your development workflow?

393. Walk through your AI-based document processing RAG workflow, how you built AI agent harnesses using Claude and OpenAI LLMs, and how you used MCP (Model Context Protocol) integrations for tool calling.

394. How do you use AI coding tools like GitHub Copilot and Cursor across the software development lifecycle, and what are the trade-offs?

395. What rules or guardrails have you introduced for teams using AI coding tools (e.g., mandatory human peer reviews, restricting sensitive data sharing)?

396. How have you designed a multi-agent system (e.g., orchestrator, retrieval, reasoning, and validation agents), including shared state management, conditional retry edges, human-in-the-loop approval, and checkpointing for failure recovery?

397. How do you structure agent memory across short-term session memory, long-term persistent memory, and semantic memory, and what metadata do you store with each record?

398. How did you implement semantic caching for your RAG system, including how you chose and tuned the cosine similarity threshold and measured the false hit rate?

399. How did you structure prompts into static and dynamic sections to implement prompt caching and reduce input token costs and latency?

400. How do you evaluate and select LLMs for different workloads (such as high-volume classification vs. complex multi-step reasoning and planning), and how do you use model routing?

401. How do you implement governance, IAM role-based access control, prompt guardrails, input/output validation, auditing with correlation IDs, and human-in-the-loop controls in an agentic AI system handling sensitive regulatory data (e.g., aligning with SOC 2 and NIST AI RMF)?

402. How do you prevent agent memory from degrading answer quality—specifically handling stale memories, contradictory memories, and unbounded memory growth?

403. Explain the difference between traditional RAG and agentic RAG in your project, and when you would choose one approach over the other.

404. How do you handle and mitigate hallucinations in RAG and multi-agent workflows?

405. What is your hands-on experience with LangChain and LangGraph, and how do their responsibilities differ when building stateful multi-step agent workflows?

406. How do you prevent infinite loops during agent and MCP tool execution in LangGraph (e.g., iteration counters, conditional routing, duplicate detection, timeouts, and recursion limits)?

407. How do you implement human-in-the-loop review and approval in LangGraph (e.g., using interrupt and checkpointers)?

408. Explain the Model Context Protocol (MCP) architecture (host, client, and server), and what MCP servers or tools have you built?

409. Do you face limitations using GPT-3.5 Turbo in production, or why is it sufficient for your legal document analysis use case?

410. Tell me about a time you used a GenAI tool and were cautious or skeptical of its output (e.g., Kafka consumer retry/offset commit advice or a generated PostgreSQL query with an unfamiliar function), and how you verified it before using it.

411. Tell me about a time you had to learn a new GenAI capability to solve a specific problem (such as using GenAI to generate structured test scenarios and failure cases for a Spring Boot API), and how you reviewed and adjusted the outputs.

412. Tell me about a time you had to handle sensitive or confidential information when using GenAI tools—how did you ensure appropriate data protection and what specific precautions did you take?

413. How are you integrating agentic AI, MCP servers, RAG, vector databases, embeddings, and LangChain into your existing Java/Spring Boot architecture, and what challenges have you encountered (such as API authorization, input validation, failure handling, and RAG chunking/retrieval quality)?

414. Walk through your typical day-to-day workflow using AI coding assistants/agents, how it changed your development speed and focus compared to before using AI, and how you ensure sensitive data is not leaked.

415. What challenges, failure modes, or bottlenecks have you encountered when working with AI coding agents (e.g., hidden assumptions, missed edge cases, incomplete test assertions), and how do you structure prompts (e.g., inspect-first, plan-then-implement) and validate outputs to mitigate them?

416. Do you have experience in GenAI development (e.g., agentic SDLC pipelines, LLM integration workflows, Amazon Bedrock, OpenAI APIs, Spring AI, and LangChain)?

417. Why did you choose an LLM (via AWS Bedrock) with a system prompt to evaluate AI use case readiness instead of traditional deterministic rule-based programming, and when is an LLM justified over rules?

418. How would you extend your system prompt or integrate external knowledge bases and tools if the use case readiness evaluation requires additional enterprise context?

419. Describe a situation in your GenAI/RAG project where the LLM generated confident but incorrect or unsupported answers—how did you debug the retrieved chunks, test edge cases (like conflicting policy info or out-of-scope queries), and improve user trust with source citations?

420. Tell me about your experience working with GenAI, agentic workflows (e.g., agentic SDLC), and MCP tool integrations.

421. How do you use AWS Bedrock and AgentCore, and how do you configure/select models, prompts/skills, and tools (such as MCP gateways) per agent?

422. How do you manage context window limits, request payload size limits, and prompt caching in AWS Bedrock?

423. How are your AI agents triggered and used across event-driven webhook workflows versus conversational support chatbots?

424. How do you maintain multi-turn conversation history/state (e.g., session IDs in DynamoDB) and prevent exceeding token limits across turns?

425. Do you use AI coding assistants such as GitHub Copilot in your development workflow?

426. How did you implement controls and guardrails across input (PII detection, prompt injection detection), retrieval (RBAC/permission-aware retrieval, context validation), and output (PII masking, grounding checks, fallback responses) stages in your LLM/RAG system?
