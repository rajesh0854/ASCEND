# Scenario-Based & System Design Questions

Total unique questions: **367** (from 502 extracted mentions across 159 transcripts)

---

1. Analyze the Python search engine pipeline end-to-end to identify where relevant documents are being lost (specifically investigating candidate truncation before sorting), and explain based on what criteria the 69 articles are partitioned across the 4 shards.

2. Walk through the end-to-end retrieval funnel for a query (from indexing and shard routing to final search result scoring).

3. Given bug report SEARCH-377 (missing relevant articles), reproduce the issue, trace the affected articles through the entire retrieval and ranking pipeline, and identify the exact elimination stage and root cause (file, function, evidence) without modifying the code first.

4. Analyze the NBA scoreboard Python repository (`render.py`, `scoreboard`, `data/games`) against its 9 contract rules, explain the architecture and execution flow, and identify the exact defects with supporting evidence without modifying the code.

5. Walk through the high-level four-layer architecture of your AI-driven incident response system and the engineering problem it solves.

6. How do you troubleshoot an API service failure in production step-by-step, and can you walk through a concrete example (e.g., an AWS Step Functions workflow suddenly timing out)?

7. Suppose 200 requests are submitted to create 200 jobs, but only 190 jobs are created—how would you investigate layer-by-layer (API, validation, database, Step Functions orchestration, race conditions) where the 10 requests were dropped?

8. How would your debugging and recovery approach change if the missing-jobs issue occurred at a much larger request scale (automated reconciliation, batch-level log filtering, and idempotent reprocessing)?

9. Walk through the high-level architecture of your LLM agent automation and Java 8-to-21 backend modernization project.

10. What key engineering learnings, latency bottlenecks (e.g., sequential LLM/API calls, Lambda timeouts), and optimizations did you discover during load testing and production rollout?

11. System Design: Design an end-to-end AI-powered infringement investigation platform, including ingestion, workflow orchestration, reviewer dashboard, audit/evaluation feedback loop, and an interactive reviewer copilot.

12. Tell me about a time you faced a last-minute deadline or urgent integration issue (e.g., third-party API timeouts in a Go security scanner on GCP) and how you resolved it.

13. Explain the business problem (8-12 min manual investigations) and high-level 3-agent architecture for your Notice of Infringement automation project.

14. How does the interactive reviewer copilot workflow operate end-to-end (React frontend, Java 21 orchestrator, DynamoDB conversation context, authenticated tool execution, SSE streaming, and audit logging)?

15. How did you approach initial architectural design, diagramming, API contracts, failure-scenario documentation, and trade-offs before implementation?

16. What were your primary performance targets, straight-through processing metrics, and 6-month project delivery timeline/milestones?

17. In an event-driven control plane where CI/CD publishes agent creation/update events to an internal messaging system (like Kafka) and duplicate events may arrive multiple times, how do you ensure schema validation, idempotency, and safe Kubernetes resource provisioning without duplicates?

18. Walk through your background and experience across Python backend engineering, ML, and production GenAI/RAG systems.

19. An LLM/RAG system summarizing multi-country legal documents is hallucinating legal clauses, missing critical details, or mixing country-specific legal contexts—how would you debug, fix, evaluate, and govern the pipeline?

20. A GenAI system generating pharmaceutical and financial advertisements is producing misleading or non-compliant claims (e.g., exaggerated efficacy or guaranteed returns)—how would you investigate and architect a multi-stage compliance validation pipeline?

21. A legal RAG application suffers from both high response latency and incorrect answers—how do you diagnose and optimize both latency and accuracy simultaneously without sacrificing one for the other?

22. How have you built end-to-end AI pipelines—from data collection and transformation across cloud and on-prem services through deployment, testing, and structured output delivery?

23. When proposing a new AI/ML pipeline to replace an existing solution, how did you use A/B testing to validate better lead generation and lower inference costs and communicate those results to stakeholders?

24. What business problem did your agentic AI system address, and why was traditional rule-based automation insufficient for that workflow?

25. How did you implement governance for your multi-agent system—covering least-privilege access control, tool governance, human-in-the-loop approvals for sensitive actions, pre-deployment evaluation, and audit/versioning?

26. Describe the architecture of your intelligent document processing and compliance automation platform (ingestion, LLM classification/structured JSON extraction, RAG grounding, LangGraph orchestration, and deployment/monitoring).

27. In your document ingestion layer, where do documents originate, how are they ingested, validated, and tracked (e.g., document ID and correlation ID), and why do you decouple ingestion from AI inference?

28. How is authentication and authorization implemented across your document ingestion API and AI platform (e.g., OAuth 2, JWT, API Gateway, and Spring Security)?

29. System Design: Design a centralized AI model serving platform that lets multiple teams independently develop, register, deploy, scale, and monitor models without building their own serving infrastructure.

30. Where and how do you implement human-in-the-loop approval checkpoints for sensitive operations in a multi-agent workflow (such as using LangGraph interrupts)?

31. How do you handle failures, timeouts, bounded retries, exponential backoff, and fallback or escalation across LLMs, MCP tools, validation checks, and agents in a multi-agent system?

32. How would you design a model selection and routing strategy across different workloads—such as a high-volume classification agent versus a reasoning-heavy planning agent—and what criteria matter for a regulated enterprise client?

33. How do you implement production AI governance across usage policies, input/output guardrails (PII, prompt injection, grounding), auditability, and human oversight, and how does it align with frameworks like SOC 2 and NIST AI RMF?

34. What happens in a RAG system if the vector database is unavailable or returns no relevant documents, and how do you prevent the LLM from hallucinating using fallback knowledge or prompt instructions?

35. Why build an autonomous multi-agent system instead of using deterministic workflow orchestration like AWS Step Functions, and how do you control agent token and model costs (e.g., tiered models and rule-based bypasses)?

36. When a RAG system hallucinates, how do you diagnose the root cause (e.g., irrelevant retrieved chunks vs. overly long or inconsistent prompts vs. unclear queries) and mitigate it?

37. In a LangGraph multi-agent workflow, how should an agent and supervisor handle state updates and error propagation when the vector database cannot be reached?

38. Why did you build an autonomous multi-agent system instead of using AWS Step Functions for workflow orchestration?

39. How do you handle vague initial requirements from stakeholders before implementing an AI solution?

40. How do you onboard new team members and share new AI capabilities across your team?

41. How would you design an automated QA test-failure classification and intelligent routing system using automation logs and historical tickets when historical labels are unreliable?

42. How would you evaluate and safely roll out an automated failure-routing system into production (e.g., metrics, shadow mode, phased rollout)?

43. Under a tight deadline, would you feed raw automation logs directly into an LLM, or how would you build a lightweight alternative?

44. Tell me about a time you noticed a quality issue caused by an upstream team (where you weren't the owner) and how you took ownership to resolve and prevent it.

45. Describe a retrieval failure you debugged in a RAG pipeline (e.g., missing a critical exception across page/chunk boundaries) and how you fixed it (e.g., parent-child chunking).

46. How would you design an AI agent to systematically explore and test a video game for defects without missing edge cases, and ensure failures are reproducible?

47. Walk through your enterprise agentic AI project (e.g., AML investigation automation): what was the end-to-end architecture, human-in-the-loop compliance design, and your specific ownership?

48. How did you design MCP servers to allow AI agents to access customer transaction histories and risk profiles without giving the LLM direct database access?

49. How do you handle user and service-level authentication and authorization (e.g., Entra SSO, OAuth 2.0, JWT validation) across FastAPI and MCP servers?

50. What are the main patterns for integrating AI/LLMs into existing enterprise applications?

51. When should you use a deterministic workflow instead of an autonomous agentic system, and what are the trade-offs?

52. How do you decide when to implement a tool directly in-process versus exposing it through a dedicated MCP server?

53. Walk through an enterprise agentic AI assistant you built, including the business problem and overall system architecture.

54. Since the Bedrock Converse API is stateless, how do you design and manage short-term and long-term conversational memory?

55. How do you systematically troubleshoot degraded response quality in a RAG pipeline across ingestion, retrieval, and generation stages?

56. Describe the hardest architectural decision you made in an AI project (e.g., migrating from a single-agent to a LangGraph multi-agent architecture), including state/checkpoint challenges and trade-offs.

57. How do you handle transient LLM API failures, tool execution errors, durable state recovery, and idempotency in a multi-agent workflow?

58. How did you incrementally integrate AI agents with legacy enterprise/healthcare REST APIs and databases without modifying the underlying systems?

59. How do you test and log AI applications handling sensitive healthcare data (PHI) without exposing sensitive payloads?

60. Describe a production latency issue you encountered in an agentic RAG workflow and how you traced and resolved it.

61. How do you handle team conflicts or differing perspectives during a project?

62. How do you handle a situation where you disagree with senior stakeholders on a technical approach?

63. How do you handle a situation where the majority of the team or lead supports an approach you believe carries risk?

64. Design the end-to-end architecture and request flow for a banking chatbot/agent handling a customer query (e.g., checking a credit card balance), covering API Gateway, JWT authentication, intent detection, MCP tool invocation, parameterized SQL database queries, content guardrails, and CloudWatch telemetry.

65. Why would you use MCP as an integration layer over existing backend APIs without breaking the UI, and how would you design tool definitions, input schemas, authentication/authorization, and standardized error responses?

66. If an AI agent triggers duplicate/dual financial transactions in production, how would you debug the root cause across LangSmith, CloudWatch correlation IDs, and the database, and how would you prevent it (e.g., API idempotency)?

67. How would you diagnose and handle a failure case in a RAG chatbot? (Note: specific failure details were cut off/uncaptured at the end of the transcript.)

68. Design a production-ready MCP server that reads workflow instructions from a Markdown specification file—covering protection against prompt injection/arbitrary execution (fixed action registry and allowlist), handling ambiguous specs, transport/OAuth authentication, file-hash versioning/reloading, idempotency and approval-gated actions, OpenTelemetry audit logging, and testing.

69. Design a production-ready MCP server that reads workflow instructions from a Markdown file, handling ambiguity, prompt injection/safety, transport, versioning, idempotency/approvals, observability, and testing.

70. How would you design and run long-running, stateful AI agents on stateless, time-limited serverless platforms like Azure Functions (e.g., for processing a claim document)?

71. How do you approach ambiguous AI problems with evolving requirements and no predefined architecture (e.g., running measurable PoCs comparing graph-based retrieval against a hybrid retrieval baseline)?

72. Design a hierarchical intelligent router for multi-source enterprise knowledge retrieval (direct API/tool routing, hybrid retrieval, graph traversal + vector search) while optimizing for cost, latency, permissions, and evaluation.

73. Where in the software engineering lifecycle (e.g., on-call debugging, alert triage, multi-service feature changes) can AI agents be leveraged, what risks do they introduce, and what sandboxing, CI/CD validation gates, and access controls would you establish?

74. Describe a situation where a multi-step LLM/agentic tool-calling workflow was failing without a clear single root cause—how did you break down the failure stages, debug it, and improve reliability?

75. How do you ensure stability and manage risks when chaining multiple AI components together, as well as when switching third-party LLM providers or upgrading model versions?

76. How do you design guardrails and human-in-the-loop controls in GenAI/agentic systems to handle low-confidence predictions, infinite loops or timeouts, and out-of-context queries?

77. Give a real-world example of a complex problem where you used AI/Copilot to solve it.

78. Walk through a key AI/ML project where you were the main contributor, covering end-to-end architecture, key technical challenges (such as preventing unsupported clinical responses), and production impact.

79. How would you design a pipeline to parse mainframe artifacts, extract business rules and dependencies, validate them against JSON schemas, and make them searchable via RAG?

80. How do you preprocess heterogeneous and scanned PDF documents—including table extraction (PyMuPDF/pdfplumber), OCR (Tesseract), removing repeated headers/footers, and handling rotated pages—before chunking?

81. How did you integrate GPT models into your backend API to handle concurrent requests without blocking (async processing, connection pooling, timeouts, and rate limiting)?

82. How do you implement authentication (OAuth2/JWT), RBAC, and document-level access control during RAG retrieval?

83. How do you detect and mask PII/PHI at the application layer (e.g., regex, SpaCy NER, Microsoft Presidio) before sending text to an external LLM?

84. How do you flag urgent or low-confidence customer conversations (using sentiment and confidence thresholds) and escalate them to human-in-the-loop review?

85. Walk through the end-to-end architecture (offline ingestion pipeline and online query/agent pipeline) of your enterprise RAG platform on AWS (S3, Lambda, Bedrock, OpenSearch, FastAPI, LangGraph, DynamoDB).

86. How did you design a caching layer for frequently asked questions in your RAG pipeline while respecting user permissions and preserving original citations?

87. How would you systematically debug and fix a RAG pipeline that is returning low retrieval quality or wrong answers?

88. If your RAG application is responding slowly, how would you break down end-to-end latency across stages (API, embedding, OpenSearch, re-ranking, LLM generation) and optimize each bottleneck?

89. Walk through your recent AI/ML project (predictive ML on telemetry data plus LLM/RAG workflows), your role as an IC, and its production deployment status.

90. Why use LangGraph instead of traditional Python `if-else` conditions and loops to orchestrate multi-step AI workflows?

91. How do you handle errors, retries with exponential backoff, timeouts, and fallbacks across API, chain, and retrieval levels in a production LangChain application?

92. Describe a production multi-agent AI system you built (such as an HR text-to-SQL data analyst chatbot), including model routing (GPT-4o / reasoning / mini models) and your architectural responsibilities.

93. What was the business use case and user workflow for integrating the HR analytics chatbot into the leadership dashboard?

94. Why build a custom production multi-agent RAG/text-to-SQL system instead of using an off-the-shelf tool like ChatGPT, Gemini, or Copilot?

95. Share another AI/ML use case you worked on (such as extracting confidential tax PDFs and applying business logic calculations in the finance domain).

96. How and when do you design a human-in-the-loop (HITL) workflow—including confidence thresholds, feedback loops for model retraining, and audit trails—for critical AI use cases?

97. How do company leaders interact with your HR chatbot via the dashboard, and why did you build a custom production multi-agentic RAG solution instead of using out-of-the-box ChatGPT, Gemini, or Copilot?

98. Describe another GenAI/document-processing use case you built (such as extracting confidential shareholder tax information from PDFs and applying business logic).

99. How and where would you design Human-in-the-Loop (HITL) validation, confidence-based flagging, feedback loops for retraining, and audit trails in a critical AI pipeline?

100. Walk through the end-to-end workflow and architecture of your Optum healthcare AI platform (from ingestion and speech-to-text/NLP/LLM orchestration to REST APIs, HIPAA compliance, Docker/AKS deployment, and MLflow monitoring).

101. Design a multi-agent AI customer support architecture (FastAPI, BERT intent classification, LangChain, RAG, and specialized agents) to reduce handling time under 10 minutes without letting the LLM guess customer benefits.

102. How long would you estimate to implement or fine-tune this solution?

103. If you remove the prior component, how would you design enterprise integration across source systems (Salesforce CRM, claims, and benefit systems) for structured REST queries vs. unstructured document vector search?

104. How would you handle real-time updates to customer benefit data and refresh the vector index immediately (e.g., using Kafka / Azure Event Hubs and Azure Functions)?

105. How does the event-driven pub/sub architecture propagate benefit updates independently to downstream consumers (AI app, CRM, analytics)?

106. Why choose an asynchronous event-driven approach over synchronous processing, and how do you handle failures (retries, duplicate event protection, and dead-letter queues)?

107. With cost management in mind, when would you use synchronous processing versus asynchronous Kafka-based processing?

108. Should PII/PHI filtering happen before or after the LLM call, and how do you handle it in the workflow?

109. Walk through your step-by-step architecture for document-grounded Q&A with cleaning, chunking, indexing, response validation, document citations, and human-in-the-loop review.

110. How would you investigate and resolve slow API response latency in a RAG backend (metadata filtering, asynchronous API handling, and logging)?

111. Design an agentic AI assistant for a contact center operations leader that monitors call volume, agent availability, and average handle time, recommends schedule adjustments, and enforces human approval and audit logs.

112. How does data flow between the chat frontend, LangGraph agent, Python backend, and analytics/productivity APIs to compute metrics like average handling time accurately?

113. If an internal enterprise RAG/knowledge-base agent starts giving incorrect answers, how would you systematically debug it across the knowledge base, ingestion, retrieval, and prompt/model layers?

114. How would you integrate an existing enterprise knowledge retrieval service versus building a RAG pipeline from scratch?

115. How do you measure business success and enforce end-to-end security (RBAC, API security, prompt injection defense, and containerized deployment) for a GenAI/RAG system?

116. How would you coordinate multiple agents working together so they maintain shared state/memory and do not repeat the same work?

117. Is your GenAI support assistant internal or customer-facing, and how did you design the document ingestion and indexing pipeline for ~8,000 internal policy documents?

118. How did you handle document additions, updates, and deletions in the vector index without rebuilding the entire index from scratch?

119. How do you identify and delete old chunks in the vector database when a document is updated or deleted (and why delete by document ID rather than matching text)?

120. Walk through your professional background and recent AI/ML projects.

121. How did the business view the demand forecasting improvement (31% to ~24% WAPE), and how did you address remaining underperforming stores and promotional/seasonal patterns?

122. Who are the target users of your GenAI support assistant (internal support vs. customer-facing), and how does its end-to-end document ingestion architecture work?

123. How did you design incremental document updates, additions, and deletions in the vector index without rebuilding the entire index?

124. How do you identify and remove old chunks for an updated policy document in the vector database?

125. Walk through your background and key enterprise GenAI project (clinical RAG-based knowledge assistant), including the business problem and end-to-end architecture.

126. How did you implement document-level access control and metadata-based filtering so users only retrieve documents they are authorized to see?

127. How did you design API Gateway integration, user-level rate limiting, timeouts, exponential backoff retries, and fallback models for LLM failures?

128. Should raw PII detected by guardrails ever be written to application logs?

129. Tell me about your background across ML, cloud engineering, and agentic AI.

130. Production Incident Scenario: How would you classify the severity of an AI refund pipeline bug that refunds more money than requested?

131. Production Incident Scenario: How would you prioritize multiple customer refund complaints and immediately mitigate ongoing financial impact while notifying stakeholders?

132. Debugging Scenario: How would you investigate the root cause of a merchant mismatch (e.g., Amazon vs. Walmart) end-to-end across Redis cache, database, API, AI agent, and frontend?

133. Debugging Scenario: How would you prove whether Redis caching is causing the data mismatch rather than the database?

134. Debugging Scenario: Explain how a poorly constructed Redis cache key (e.g., using partial card digits) or TTL/cache population bug could return another merchant's transaction.

135. Tell me about your background and draw/explain the high-level architecture of your enterprise RAG chatbot, including target users, team collaboration, and your role.

136. Did you build the frontend UI (React/Angular) or focus on the backend AI/RAG integration?

137. Latency Debugging Scenario: If a RAG chatbot takes ~8.2 seconds (200ms retrieval, 8s LLM inference), how would you diagnose the bottleneck and reduce latency?

138. How do you ramp up on a new LLM technology and build a POC connecting it to company data, and what challenges did you encounter?

139. Agent Reliability Scenario: How would you handle external tool failures in an AI agent (identifying root cause in logs, exponential backoff retries, stopping infinite loops, and fallback mechanisms)?

140. Multi-User Latency Scenario: How would you troubleshoot and verify latency improvements when multiple concurrent users experience slow responses in a RAG chatbot?

141. System Design Whiteboard: Design an enterprise RAG-based chatbot end-to-end, separating the offline document ingestion pipeline from the online query/retrieval pipeline.

142. Tell me about your experience in data science, machine learning, cloud platforms, and generative AI.

143. Which AI coding assistants (e.g., Codex, Claude Code) do you use in your daily development workflow?

144. Walk through your GPU and AI infrastructure market research project at JPMorgan: what was the business requirement, how did you evaluate cloud-based GPU capacity versus dedicated infrastructure, and how did you translate findings into forecasts and scenario-based cost models?

145. Walk through the end-to-end architecture and workflow of your AI-powered prior authorization review system, from provider document intake to nurse dashboard review.

146. How would you handle concurrency and prevent duplicate reviews when multiple nurses open the same prior authorization case simultaneously in the dashboard?

147. How would you design and scale this prior authorization prototype into a production target-state architecture (covering frontend, backend, database/document storage, policy retrieval, and multi-agent orchestration)?

148. Describe a challenging problem you solved in your GradPath project that required in-depth root cause analysis, and explain how you generated valid academic plans without violating curriculum or prerequisite rules.

149. What edge cases did you encounter in the GradPath project (such as multiple valid course combinations), and how do you diagnose bottlenecks and blockers when improving an application?

150. Walk through a debugging scenario where users could not submit requests due to a backend database failure—how did you trace the execution flow from the frontend network tab through Spring Boot layers, JDBC/connection pools, SQL execution, and transactions to verify the fix?

151. How do you design for scalability and high availability in your system, and what is the expected daily user scale for the GradPath project?

152. Reconcile why offline evaluation scores for the AI Refund Assistant remained strong over six weeks while customer feedback (`feedback.csv`) and execution traces showed failures; identify the root causes across `pipeline.py`, `eval.py`, `orders`, and `policy.json`, back them with specific feedback rows and traces, and propose or implement fixes.

153. If the nested group inheritance bug in the RBAC policy engine had already shipped to production, what would its security impact be (false denials to legitimate users vs. unauthorized access)?

154. If production logs show a large number of potential unauthorized access records, how would you validate the findings against historical policies and prioritize investigation/remediation?

155. In a RAG system with 100,000 documents, if querying a country's policies (e.g., Ireland) retrieves another country's policies (e.g., England), how would you debug and fix the issue across the retrieval, augmentation, and generation layers?

156. How would you adapt a RAG system to handle multi-intent queries spanning policies, geographical locations, and financial findings while accurately filtering by country?

157. How would you safely add a new column to a large production table and backfill historical records without locking the table or breaking downstream consumers (expand-write-backfill-migrate-contract pattern)?

158. If a SQL join produces an unexpectedly massive row count (e.g., hundreds of millions of rows instead of ~10 million), how would you diagnose and fix a many-to-many join row explosion?

159. How would you find duplicate claim IDs when the dataset is too large to fit into memory (e.g., billions of records using PySpark, chunking, or external hash partitioning)?

160. If a deployed ML model's performance drops suddenly in production, what root causes would you investigate (data drift, concept drift, data leakage, training-serving skew, overfitting)?

161. In a RAG pipeline, if the relevant document exists in the database but the system still fails to produce the right answer, how do you systematically troubleshoot retrieval (top-K, indexing, re-ranking) and embedding quality?

162. How do you design an event-driven pipeline to keep a vector database synchronized when source documents are added, updated, or deleted?

163. How do you handle API timeouts, retries with jitter, error handling, and escalation to human-in-the-loop approval in an agentic workflow?

164. How do you prevent an AI agent from repeatedly calling the same tool with the exact same parameters?

165. How do you enforce document-level RBAC/ACL permissions during RAG retrieval so users only access authorized chunks?

166. Walk through your end-to-end API testing strategy from a Swagger/OpenAPI specification (positive, negative, schema validation, and database verification).

167. How do you automate JSON response validation against an OpenAPI schema (e.g., using REST Assured, Karate, or Playwright with Zod)?

168. How do you test APIs with database side effects and asynchronous downstream service dependencies (mocking external services, polling for status changes, Pact contract testing, and teardown)?

169. How would you architect a shared API test automation framework across 10-20 interdependent microservices (config management, API client wrappers, DB assertions, DSL, reporting, and mock servers)?

170. Live debugging: Inspect an OpenAPI 3.0.4 spec and fix failing Java API tests (resolving HTTP status code mismatches such as 200 vs. 204 and replacing an existing ID with a non-existent ID to verify 404 handling).

171. What are the risks of running automated API tests against a shared public API (e.g., test data pollution from concurrent callers, flaky assertions, rate limiting, and third-party downtime)?

172. In a Kafka-based payment service, how do you prevent duplicate payment processing if the application crashes after calling the payment gateway or saving to the DB but before committing the Kafka offset (including concurrent consumer race conditions)?

173. How do you troubleshoot and fix a lost-update data corruption bug when concurrent requests update a customer's account balance simultaneously (application-level synchronization/atomic operations vs. database-level atomic updates, pessimistic/optimistic locking, and per-account serialization)?

174. How do you diagnose a continuously growing memory leak in a long-running Go microservice (analyzing heap inuse/alloc profiles with pprof, GC retention, unbounded caches, and goroutine/channel/mutex leaks)?

175. Walk through the offline vs. online system architecture for embedding pre-computation, FAISS indexing, and Redis caching, including sharding, TTLs, horizontal scaling, and incremental updates for new content.

176. How many internal users did the legal RAG system target, and what access scope or constraints applied?

177. How did you define KPIs and business success criteria (beyond answer accuracy) to prove the legal RAG assistant was delivering expected business value?

178. In a B2B scenario, how would you design an end-to-end entity resolution pipeline to map noisy transaction records to canonical organization IDs and names (covering normalization, candidate generation, fuzzy/exact matching, and ML scoring with XGBoost/logistic regression)?

179. Why would you use Python and ML for bulk entity matching and invoke an LLM only on selected ambiguous cases rather than every transaction?

180. Walk through the end-to-end architecture of your multi-touch marketing attribution and customer behavior analytics pipeline (ingestion from clickstream/billing into S3, Glue/Python ETL, leakage-free feature engineering, scikit-learn/NumPy modeling, and time-based validation).

181. How do you evaluate an AI agent automation opportunity, and how do you decide whether you truly need an AI agent versus traditional automation or a simple API integration?

182. Which business or finance processes (such as Accounts Payable, Accounts Receivable, Record-to-Report, Procure-to-Pay, or Order-to-Cash) have you worked on, and how would you apply an AI agent to automate a process like Accounts Payable?

183. How would you integrate AI agents with enterprise systems (such as production planning, warehouse/inventory, or financial planning and reporting systems) while keeping critical transactions controlled through backend workflows?

184. How do you work with business stakeholders or customers who have little or no AI knowledge to uncover pain points, identify the right AI/automation opportunities, and guide them from POC to production?

185. If you were speaking with a CIO about AI adoption, what questions would you ask them?

186. How do you approach leadership and handling unknown-unknowns when working with AI technologies that evolve every day?

187. How did you redesign your AWS data pipeline (using S3, AWS Glue, SNS, SQS, Lambda, and CloudWatch) to reduce data refresh latency from 48 hours to under 2 hours?

188. When your initial time series forecasting model had lower accuracy than expected, what systematic steps did you take to diagnose and improve it instead of immediately swapping algorithms?

189. Who are the target stakeholders for the Disney legal intelligence system, and what specific business problem does it solve across Disney's business units?

190. How do you evaluate a new fraud detection model against an existing production model and adjust prediction thresholds while meeting minimum recall requirements?

191. What was your main challenge in improving fraud detection while reducing false positives, and how did you use error analysis and feature engineering (e.g., transaction velocity) to solve it?

192. Give an example where your data science analysis directly influenced a business decision (such as adjusting risk thresholds).

193. How do you communicate complex ML models and findings to non-technical business stakeholders?

194. Tell me about a production incident you handled after a Kubernetes deployment (e.g., 5xx API errors after a Harness deployment)—how did you triage, roll back, and implement permanent fixes?

195. Review a Kubernetes ML deployment that has a single replica, `:latest` image tag, hardcoded API keys, a pickle model file, root container execution, no health probes, and direct public LoadBalancer exposure—what reliability and security issues do you identify and how would you fix them?

196. How would you diagnose and resolve a GPU pod failing to schedule in Kubernetes when 3 GPU nodes have taints without matching tolerations, 5 nodes lack the expected `nvidia-a100` accelerator label, and the pod requests 4 GB of memory?

197. A Kubernetes pod serving a 7B parameter LLM with a 4 GB memory limit crashes with OOMKilled—how would you troubleshoot it (logs, Prometheus, `nvidia-smi`), estimate memory requirements (e.g., FP16 weights), and fix it?

198. In your urgent-request pipeline change, were urgent requests routed exclusively to the new SQS and Lambda path, and how did their triggering/processing change?

199. Design a distributed rate-limiting configuration system that propagates customer rate-limiting rule updates to regional/global rate-limiting servers within a 10-minute target, supporting rollout visibility, rollback, failure/disconnect handling, and stale-config server removal via a gateway.

200. How do you propagate configuration changes from the config database to regional distributors and rate-limiting server sidecars (e.g., durable changelog + persistent gRPC streams), and how do sidecars recover after a connection drop?

201. Given a 10-minute propagation target, how can you simplify distribution and reduce metadata fan-out load using batched versioned manifests and snapshots in object storage behind a regional cache or CDN?

202. How do you decouple layers in the configuration distribution pipeline so that slow or busy downstream rate-limiting servers do not put load/backpressure on upstream layers (e.g., using a durable pub-sub log like Kafka)?

203. How does a newly started rate-limiting server bootstrap its configuration from a periodic snapshot without missing concurrent updates (e.g., tracking the snapshot's corresponding log offset)?

204. How do you prevent out-of-order configuration updates from overwriting newer rules, and how do you ensure snapshots align with exact log positions during catch-up?

205. What is the biggest operational risk of distributing a bad rate-limiting configuration globally (blast radius), and what impact could it have?

206. How do you handle delegation limits and optimize query performance when working with large Dataverse datasets in Canvas Apps (e.g., avoiding non-delegable functions like Year, Search, or GroupBy in favor of delegable functions like Filter, StartsWith, Sort, and LookUp)?

207. How do you prevent infinite loop issues in Power Automate flows when updating a record triggers the same flow (e.g., using trigger conditions, processing flags, and the Terminate action)?

208. How do you implement try-catch error handling and error logging in Power Automate flows (e.g., using Scope controls, Configure run after settings, staging tables, and email notifications)?

209. Can you walk through a recent system integration project you worked on, including the architecture, data flow, and technologies used?

210. In your SharePoint integration, did the external side require any custom integration work, or was it handled entirely on your side, and why did you migrate it from Node.js to Python?

211. How would you structure your codebase, canonical domain models, and integration orchestration layer to support synchronizing cardholders and credentials across multiple partners?

212. What is the difference between a connector and an adapter in an integration architecture, and what responsibilities does each have?

213. How would the integration architecture change if, instead of calling a partner API directly from the cloud, you deploy a local connector agent inside the partner's on-premises network?

214. What are the key operational, synchronization, idempotency, and troubleshooting differences (such as handling firewalls, retries, dead letters, duplicate credentials, DNS/proxy checks, and 401/403 errors) between a cloud-to-cloud integration and an on-premises local agent architecture?

215. How would you handle connection loss, missed event recovery, state comparison, and conflict resolution when credentials or access data change while an on-premises agent is disconnected?

216. How would you automate the recovery, reconciliation policy, and conflict-handling workflow after an on-premises agent reconnects?

217. If an AI agent produces an incorrect answer in production, what systematic debugging and root-cause analysis process do you follow?

218. How do you keep agents accurate and govern tool discovery when scaling to hundreds of agents and tools (e.g., 300 agents and 500 tools) where putting everything in the context is too large?

219. How do you detect and prevent an AI agent from getting stuck in an infinite loop at both the orchestration and execution levels?

220. How would you design multi-layered guardrails and approvals to prevent an autonomous agent from executing harmful or destructive actions (such as canceling all approved leaves)?

221. Can you walk through the architecture and asynchronous workflow of the ML evaluation system you worked on at Amazon?

222. In your Amazon ML evaluation system, how do you handle request failures, network timeouts, and client retries using idempotency keys and DynamoDB conditional writes (including rejecting key reuse if the request content differs)?

223. What was your specific engineering contribution to the ML evaluation infrastructure compared to the applied/data scientists' model work?

224. System Design: Design a multi-tenant GenAI batch evaluation service shared by 20 teams (supporting ~12 standard jobs/minute, 1,000 prompts/job, 1 model call/prompt at 2s average latency, plus multi-hour large jobs) that validates requests synchronously, returns a job ID, and executes evaluations asynchronously.

225. In the GenAI batch evaluation service, how do you handle model provider rate limits (HTTP 429s), token limits, and fair capacity scheduling across the 20 tenant teams?

226. How should the batch evaluation service handle individual prompt failures—should it retry only failed prompts, distinguish transient vs. permanent errors, and return partial results?

227. How should job cancellation be handled in the batch evaluation service so that new prompts stop being scheduled while completed results are preserved?

228. In the batch evaluation service, if Worker A loses connectivity, its queue visibility timeout expires, and Worker B picks up the prompt, how do you prevent Worker A's late response from overwriting Worker B's result or double-counting progress?

229. To minimize duplicate model provider charges across worker retries, can you rely solely on the model provider's idempotency keys, or does your service still need its own consistency guarantees?

230. How do you prevent multiple workers from concurrently claiming or committing the same prompt task (e.g., combining queue visibility timeouts with DynamoDB attempt IDs and lease-based conditional writes)?

231. How did you design and implement Role-Based Access Control (RBAC), permission-aware retrieval, and response-level security end-to-end in your enterprise RAG application?

232. How did you investigate and resolve an issue where your RAG knowledge assistant returned incorrect bank policy answers (such as an approval limit vs. 'transaction authorization threshold') even though the correct information existed in internal documents?

233. How do you handle failing downstream APIs, timeouts, duplicate tool executions, and workflow recovery in a multi-agent system (circuit breakers, LangGraph checkpointing, and idempotency keys)?

234. Walk through an end-to-end medical device troubleshooting scenario (e.g., an ICU infusion pump occlusion alarm) using your multi-agent architecture.

235. How did you design and coordinate multiple MCP servers alongside specialized agents (Planner, Tool Executor, Retrieval, Policy Validator, Critic, and Final Response)?

236. How would you design an ingestion and processing pipeline for structured, semi-structured, and unstructured documents (such as insurance PDF policy schedules and endorsements) into a RAG-ready vector store?

237. How would you handle scanned PDFs (OCR/Document AI), document classification, deterministic validation, and human-in-the-loop review for ambiguous critical fields before indexing?

238. What are the main technical risks and bottlenecks when ingesting millions of documents (OCR quality, hallucinations, resource contention, LLM API latency/concurrency), and how do you mitigate them?

239. Why should you avoid using an LLM for deterministic or nested JSON data extraction, and what tools (OCR, Pydantic, PySpark) would you use instead?

240. Walk through your current clinical document processing and medical summarization project, your role on the team, and the architecture you built.

241. What key architectural decisions did you make in your clinical GenAI application (such as choosing RAG over long-context prompting, Pydantic output validation, and decoupling document processing, retrieval, and orchestration from a monolith)?

242. What production challenges did you encounter in your clinical GenAI system (large-scale preprocessing, access control, clinical hallucinations) and how did you resolve them?

243. How do you design prompt templates and security controls in a banking RAG pipeline, and why are prompt instructions alone not a sufficient security boundary?

244. How do you design human-in-the-loop guardrails and safely progress an AI agent from human-approved recommendations to higher autonomy (using golden datasets, historical replay, shadow testing, and canary releases)?

245. How do you investigate and debug cross-service API latency spikes or synchronization failures in a microservices architecture (using correlation IDs, logs, metrics, and deployment/pod state)?

246. How was ownership divided between payment engineering and ML/Data Science teams when integrating a SageMaker-hosted XGBoost fraud model into payment authorization, and how did you define the integration contract and SLAs?

247. How do you prevent an ML fraud scoring outage or timeout from bringing down the payment authorization flow or causing duplicate charges (circuit breakers, Redis fallback risk rules, idempotency keys)?

248. Describe a major backend API optimization you delivered at Yahoo Calendar—what bottlenecks did you eliminate and what measurable impact did it have?

249. How do you implement reliable payment orchestration using the transactional outbox pattern and Kafka, and how do you handle ambiguous downstream timeouts without causing duplicate payments?

250. When a payment's downstream status is unknown due to a timeout, what do you display to the customer versus the operations team, and how does the reconciliation process resolve it?

251. How did you design Discover's pre-authorization risk evaluation pipeline to meet a strict 10-millisecond latency SLA?

252. How do you approach owning a feature end-to-end across API contracts, backend services, frontend UI, database changes, deployment, and production support?

253. How would you design a scalable AI agent workflow to validate compliance and suggest improvements for 20,000 published campaigns without sending them all in a single LLM request?

254. Walk through a Saga pattern you implemented: what were the orchestration steps, how did compensation work (especially on timeouts), and where did you persist the saga state?

255. Walk through your pull request review process for backend, frontend, and AI-generated code, including how you handle SonarQube quality gates.

256. How would you design a campaign creation and Meta Ads publishing workflow so that worker timeouts or partial failures never result in duplicate live, spend-incurring campaigns?

257. Describe a real production issue you encountered in a batch ML scoring pipeline and how you debugged, fixed, validated, and deployed the resolution.

258. If an LLM API call (e.g., AWS Bedrock) starts failing or returning high latency in production, how would you troubleshoot it?

259. If the input data distribution remains the same in production (no nulls, duplicates, or schema changes) but model evaluation metrics degrade, how would you diagnose and resolve the issue?

260. In Databricks, if a scheduled forecasting job fails and business stakeholders do not receive their morning reports, how do you communicate with stakeholders, recover the pipeline, validate output, and run root cause analysis?

261. How would you design automated alerting (e.g., Azure Monitor and Microsoft Teams) and regular stakeholder communication windows for critical pipeline incidents?

262. If a model deployed by another team produces incorrect predictions in production, how do you take ownership, debug the deployment/MLflow version, decide on rollback, and prevent future issues?

263. If a 10 GB file fails with an out-of-memory error on a 3-node Spark cluster with 64 GB total memory, how would you diagnose driver memory bottlenecks (`toPandas`, `collect`, decompression) and fix it?

264. How would you design inference pipelines and APIs for real-time predictions (FastAPI, async feature retrieval, online feature store) versus batch predictions (Databricks workflows, PySpark, Delta Lake)?

265. When multiple ML models share datasets or features, how do you decide whether to combine or separate their training and inference pipelines?

266. If two production models share a feature (e.g., claim frequency) and you need to change its definition for one model without breaking the other, how do you manage feature versioning and CI/CD regression testing?

267. If an application owned by another team sends automated fraud-alert emails to customers based on your model's predictions, how would you monitor false positives/business impact and establish traceability and shared ownership with that team?

268. How do you handle delayed ground-truth labels and data-latency-induced training-serving skew in production (e.g., using prediction drift, early feedback, feature freshness checks, and point-in-time joins)?

269. Tell me about a time you identified a gap (such as missing feature freshness checks before inference), faced pushback from a lead, proved it with a POC, and got it implemented.

270. Design a very low-latency real-time English-to-Spanish translation service (covering text and speech-to-text, FastAPI, loading the model once, GPU acceleration, model choice like MarianMT/GPT-4o mini, and fine-tuning for domain glossaries).

271. Describe a challenging integration issue with MCP tool responses in a multi-agent workflow and how you resolved it (e.g., Pydantic schema validation, standardized error responses, timeouts, exponential backoff, and fallback handling).

272. How do Cloud Run, FastAPI, and Google ADK work together to orchestrate agent-to-agent execution and enforce authorization, data freshness, and final validation?

273. How do you prevent infinite loops and manage durable checkpoints, retry limits, and explicit exit conditions in long-running multi-agent workflows?

274. How do you verify true task completion in an agentic workflow so the coordinator does not mark a task complete if the LLM generates an answer without required retrieved evidence?

275. How do you enforce per-user authorization (e.g., three-legged OAuth, avoiding admin tokens) and prevent cross-user data leakage in MCP tool calls?

276. After deploying a new Cloud Run revision, how do you validate it and troubleshoot HTTP errors or 500 exceptions in production?

277. Describe a challenging production issue you encountered in your multi-agent / MCP workflow, how you investigated it using logs and traces, and how you resolved it.

278. How do you enforce end-user authorization, three-legged OAuth delegation, and cross-user session/cache isolation when an AI agent calls MCP tools on behalf of users?

279. After deploying a new Cloud Run revision, how do you verify deployment health and debug production failures such as MCP HTTP errors or 500 exceptions?

280. Design a hybrid batch and real-time streaming ingestion and ML inference architecture from an on-prem Oracle database to cloud ML pipelines, and explain how you prevent training-serving skew.

281. How do you handle late-arriving and out-of-order events, idempotency, and missing critical features in real-time streaming ML inference (using Dataflow / Apache Beam)?

282. How do you handle infrastructure failures, malformed records, worker crashes, duplicate prevention, and regional outages in your streaming ingestion and inference pipeline?

283. Design an end-to-end synchronous ML system to classify 10 billion emails per day into good, spam, or phishing, covering requirements, capacity estimation, streaming ingestion, feature extraction, multi-stage classification, and feedback loops.

284. How do you explain your LLM/RAG solution and its results differently to a technical stakeholder versus a non-technical business stakeholder?

285. Tell me about how you collaborated with your team on the medical RAG project and stepped in to help a teammate who was stuck.

286. How do you debug an AI agent when it produces an incorrect answer (e.g., checking memory, wrong tool invocation, protocol, data processing, or prompt issues)?

287. How would you adapt your agent to query different database views or filtered subsets depending on the incoming user query?

288. How do you design and iteratively tighten least-privilege IAM policies when application teams are unsure of exact permissions upfront, and audit unused permissions post-deployment?

289. How would you establish AWS-to-on-premises network connectivity within one week, and how would you design the long-term network architecture across 10+ AWS accounts?

290. Describe a major Kubernetes production outage you troubleshot, including how you identified the root cause, mitigated the outage, and prevented recurrence.

291. Tell me about a time you resolved recurring Kubernetes pod failures and deployment instability (such as OOMKilled errors, probe misconfigurations, rollout tuning, and self-healing automation).

292. Describe a real-world security flaw you uncovered where authentication was implemented (e.g., SSO) but authorization checks were missing, and how you demonstrated and remediated it.

293. Conduct a threat model (e.g., using STRIDE) for a live-location sharing feature using shareable links, identifying key security and privacy risks and mitigations.

294. If a live-location shareable link feature must work without authentication/authorization, what are the main abuse scenarios and how would you mitigate them?

295. What is Server-Side Request Forgery (SSRF), why is it especially dangerous in cloud-hosted applications, and how do you prevent it?

296. Can you share a real example where authentication (such as SSO) was implemented without proper authorization checks, and explain how you identified and remediated the vulnerability?

297. How would you threat model (e.g., using STRIDE) and design security controls for a feature that lets users share a live trip location via a shareable link?

298. If the shareable live-location link feature must work without user authentication or authorization, what abuse scenarios arise and how would you mitigate the risks?

299. How did you structure your TypeScript Playwright test automation framework (including folder organization, Page Object Model, fixtures, utilities, and test data)?

300. How do you decide which test cases should be automated versus kept manual?

301. How would you design positive and boundary-value test scenarios for a payment rule limiting customer transfers or spending to a maximum of $1,000 per week?

302. How would you design integration tests across an end-to-end payment system involving UI, backend payment/customer/biller services, third-party payment gateway, card network, issuing bank, database, and notification service?

303. How would you test and handle a scenario where a payment UI times out while the backend or gateway transaction may have completed, including preventing duplicate charges on retry?

304. How would you test an end-to-end payment reversal flow when a customer is debited but the transaction fails due to a timeout, network issue, or merchant error?

305. What are the payment transaction lifecycle statuses (initiated, pending, processing, authorized, captured, completed, failed, declined, timed out), and how should the system handle declines and gateway timeouts?

306. How do you distinguish a genuine transaction from a duplicate transaction in a payment system, what causes duplicates (such as missing idempotency keys, retries, or multiple clicks), and how do you verify them?

307. How did you work with customers or stakeholders to prioritize must-have versus nice-to-have features in your product?

308. Walk through the asynchronous document ingestion workflow from file upload and validation to event queuing and background text and table extraction.

309. How do you orchestrate the document ingestion workflow versus the agentic application workflow (for example, using AWS Step Functions vs. in-application agent orchestration on EKS)?

310. How do you implement a pub/sub fan-out messaging pattern (such as SNS to SQS) to handle document processing, audit logging, and metadata updates independently?

311. How would you design a system to process 1 million embedding and inference requests under strict LLM provider TPM and RPM quotas (using a centralized Redis token bucket/sliding window rate limiter and SQS buffering)?

312. Given a 100k TPM quota and 1 million chunks taking ~500 minutes, why does actual throughput differ from TPM quota alone (RPM, batch size, concurrency, latency), and how would you address real-time RAG response requirements?

313. If you were to redesign your RAG ingestion and chunking pipeline so onboarding new document types (contracts, financial reports, technical docs) requires only configuration rather than re-architecting the platform, how would you design it?

314. How do you identify bottlenecks, scale individual services independently, and enforce access control, auditability, and deterministic human approvals in enterprise financial AI architectures?

315. How do you align an AI/RAG system architecture with business objectives, KPIs, user and data requirements, and security/compliance constraints?

316. Explain how Salesforce CPQ differs from standard Service Cloud and walk through your CPQ implementation workflow (product configuration, pricing/product rules, quoting, contracts, renewals, and ERP/OMS integration).

317. Describe your Salesforce Health Cloud and OmniStudio implementation experience, and what proportion of your work has involved building from scratch versus enhancing existing codebases?

318. How do you gather requirements and resolve ambiguities during discovery workshops with business analysts, architects, and product owners?

319. Describe the most challenging or interesting project you worked on (such as learning and implementing OmniStudio Integration Procedures, Data Mappers, OmniScripts, and FlexCards without documentation or a trial org).

320. How would you design a multi-agent application that performs static code analysis (using AST parsing, tree-sitter, Ruff/Pylint/Semgrep, and vector indexing), automated UI/ADA accessibility testing, and visual defect reporting with multimodal LLMs?

321. How would you integrate the axe-core JavaScript library with Playwright in Python to automate WCAG web accessibility and UI testing for an AI agent?

322. Describe a complex ServiceNow integration project you designed, including authentication, production failures from missing error-handling/retry logic, and how you redesigned the retry mechanism.

323. How would you architect a custom employee onboarding application in ServiceNow (evaluating out-of-the-box modules vs. a custom scoped app, licensing, table relationships, Flow Designer automation, and ACLs)?

324. How would you design a multi-level approval process with automated reminders (e.g., a three-strike rule subflow) in ServiceNow, and why choose Flow Designer over legacy Workflows?

325. How would you troubleshoot and optimize a ServiceNow instance where users are experiencing slow performance?

326. How do you choose between Integration Hub, Scripted REST APIs, Import Set APIs, and a MID Server when integrating external or on-premises systems with ServiceNow?

327. How would you implement record-level access control in ServiceNow using ACLs and Query Business Rules so end users see only their own records, managers see their team's records, and HR admins see all records?

328. How do you analyze inefficiencies in an organization's existing ServiceNow processes and pitch, budget, and roll out architectural improvements (e.g., via POCs and pilot releases)?

329. Can you give specific examples of how you refactor server-side ServiceNow scripts and workflows into Flow Designer automations to reduce technical debt and improve performance?

330. Walk through a recent full-stack/AI project you worked on, explaining how the frontend, Spring Boot backend, and Python/LangChain RAG components interact.

331. How are architectural and technical design decisions made collaboratively across your team and stakeholders?

332. How do you handle severe issues discovered during code review versus critical production issues after deployment (triage, rollback vs. targeted fix, and regression prevention)?

333. How do you troubleshoot API loading errors and implement centralized exception handling (e.g., @RestControllerAdvice) to return consistent HTTP status codes?

334. If you successfully generate an OAuth2/JWT token but an external API rejects the request, how do you troubleshoot 401 Unauthorized versus 403 Forbidden versus API gateway failures?

335. If a user presents a valid JWT token for a resource they are not authorized to access, should the API return the record, and why?

336. If a batch file processing job (e.g., Spring Batch) crashes when 70% complete, how do you implement chunk-based restartability, checkpointing, and database idempotency to minimize data loss and prevent duplicate records?

337. In Kafka, if a consumer commits a database transaction and crashes before committing the offset, how do you prevent duplicate database writes on redelivery, and should offset commits be manual or automatic?

338. If your service calls 4 independent downstream APIs that each take 180 ms, how would you reduce total latency compared to sequential execution (e.g., using Java CompletableFuture)?

339. Tell me about a recent full-stack project you are proud of, your frontend/backend/messaging architecture choices, and a key challenge you solved.

340. How did you enforce idempotency across an in-memory cache, database unique constraints, and Kafka consumers to prevent duplicate payments during retries and concurrent requests?

341. Can you share an example where an AI coding assistant suggested flawed code (such as automatically retrying payment requests on timeout), and how you identified the duplicate-charge risk and fixed it?

342. Describe a backend REST API performance challenge during peak traffic and how you used SQL query execution plans, index optimization, and centralized exception handling to maintain consistent response times.

343. How do you decide between circuit breakers, retries with exponential backoff, and rate limiting (e.g., using Resilience4j) to prevent slow downstream services from exhausting application threads?

344. Why might you choose a smaller database connection pool size for stability and consistent P95 latency rather than a larger pool for higher throughput?

345. How do you decide when to keep state local or lift state to a parent component versus introducing a global state management library like Redux in React?

346. How do you handle breaking changes to a public-facing API response structure while maintaining backward compatibility for external partners?

347. Walk through the end-to-end architecture of your GenAI-powered Legal Intelligence application (from UI and FastAPI layer to agent orchestration, retrieval/tools, and reasoning/response layers).

348. Tell me about a time your RAG pipeline response quality degraded, and how you debugged and improved it stage by stage (ingestion/extraction, chunking, retrieval, prompts, and evaluation).

349. Why did you decide to separate the list and detail endpoints into separate APIs, and was that decision based on measured performance gains or separation of concerns?

350. Tell me about a challenging technical problem you didn't initially know how to solve and how you broke it down—such as diagnosing an SLA breach during load testing between a Spring Boot service and a database.

351. Tell me about a time you had to learn an unfamiliar technology (such as Kafka event-driven messaging) quickly for a service integration, including how you learned to handle consumer failures, retries, and duplicate messages.

352. Walk through a production on-call incident involving Kafka consumer lag: how did you diagnose the lag, verify whether duplicate messages were caused by retries, identify the missing required field exception in the event contract, and coordinate a fix with the publishing team?

353. When starting a new backend or full-stack project from scratch, how do you approach designing the architecture, layers, database selection (PostgreSQL vs. MongoDB), security, testing, CI/CD, and monitoring?

354. Live debugging and AI-assisted engineering task: Diagnose and fix a bug in a multiplayer matchmaking service ('Arena Lobby - skill band widening') where extreme high/low-rated players time out without finding a match while mid-range players match quickly; inspect the codebase with an AI coding agent, propose a plan, implement configurable widening with overflow-safe effectiveBand arithmetic while preserving oldest-player matching and match-before-timeout ordering, and add tests for backward compatibility, interval/timeout boundaries, invalid configs, and overflows.

355. How would you measure the true impact of AI coding tools on engineering productivity and code quality across a team (accounting for end-to-end delivery time, rework, post-release defects/regressions, task complexity, and developer feedback)?

356. In your UseCaseRequest data model, why did you include both handlesPII and dataClassification flags—are they redundant, or how do they differ?

357. If you had to implement the AI use case readiness evaluation without an LLM, how would you design the deterministic JSON schema validation and rule-based logic for HOLD, risk gaps, and security review triggers?

358. How would you handle high-volume, low-latency read queries (e.g., 30 million requests/day) when a relational database like PostgreSQL becomes a bottleneck despite indexing (e.g., migrating to DynamoDB with partition/sort keys, GSIs, pagination, and caching)?

359. How would you investigate a sudden drop in surveillance alerts or detection volume in a pipeline (checking APM metrics, heartbeats/telemetry, confidence threshold changes, dimensional group-by slicing across site/zone/alert type vs. prior day, health logs, and deterministic batch/row-count/duplicate checks)?

360. Walk through a business scenario where you used workflow/orchestration services (e.g., ingesting CSV files from Azure Blob Storage, processing via Databricks with data/system validation, and saving results to SQL for reporting).

361. In the Java Stream API, how does lazy evaluation work with intermediate vs. terminal operators, and what happens if tradeService.getTrades() loads 10 TB of data on an application with 8 GB RAM?

362. How would you redesign or handle fetching 10 TB of trade data on an 8 GB RAM service if you cannot modify the upstream TradeService interface (e.g., pagination/offset-limit batching, intermediate S3 dump, streaming)?

363. What is the time complexity and upstream impact if 10 users call your uncached trade lookup method simultaneously or sequentially?

364. If trade data only changes once per day, how would you store and cache it locally (local DB, cache/HashMap, and daily refresh/invalidation logic) to avoid repeated upstream calls and stale data?

365. How would you join/map a small customer dataset with a large transaction dataset that must be loaded in batches under memory constraints?

366. Review your Java service code for SonarQube / code quality issues (e.g., class responsibility, returning Optional instead of null, and constructor injection vs. field-level @Autowired).

367. Your Java service is unresponsive/failing in production while CPU utilization is only 5%—how would you troubleshoot it (checking logs for OOM, Prometheus/Grafana metrics, heap memory, garbage collection frequency, and blocked/waiting threads)?
