# Deployment, Cloud Services & MLOps Questions

Total unique questions: **153** (from 213 extracted mentions across 159 transcripts)

---

1. How is data ingested, stored, and passed through API Gateway, AWS Lambda, DynamoDB, S3, and Step Functions to your Amazon Bedrock agents?

2. What is your system's traffic scale and capacity planning (daily/peak RPS), and how do you handle buffering, concurrency controls, monitoring, P95 latency alerting, Bedrock quotas, token consumption, and SLOs?

3. What does P95 latency mean, and how do you use P95 alerts to detect bottlenecks in Bedrock invocations and Lambda executions?

4. Clarify your request volume (daily vs. monthly)—how many cases go to human review per day, and how do SQS, Lambda concurrency, and Step Functions handle peak traffic?

5. How much of your recent work has focused on AI agent development versus backend runtime modernization (upgrading Java 8 services to Java 21)?

6. Describe your hands-on experience with Kubernetes, deploying Python/FastAPI ML and agentic inference services, monitoring golden metrics in CloudWatch, and building Kafka-based event-driven pipelines.

7. How would you design CI/CD, Kubernetes deployment, end-to-end tracing, monitoring (latency, cost, hallucinations, tool failures), and security/auditability for a production AI agent?

8. Which technical areas in platform engineering, Kubernetes, or enterprise AI infrastructure do you want to strengthen over the next year?

9. An Azure analytics platform experiences intermittent slowdowns specifically during morning hours—how would you systematically investigate across infrastructure (Azure Monitor/AKS), application (App Insights), database (Azure SQL/Synapse), and scheduled ETL/ADF/Spark pipeline layers and resolve the contention?

10. A critical service runs successfully on AWS (EKS) but fails on Azure (AKS)—how would you mitigate business impact via failover and systematically isolate environment-specific differences across deployments, observability, networking/NSGs, IAM vs. Entra ID, and Kubernetes pods/Terraform drift?

11. How do you monitor model performance in production (across batch and real-time inference), detect and mitigate model drift (e.g., via ensembling), and report predictions and KPIs to stakeholders?

12. Which parts of your agent governance, evaluation harness, trajectory monitoring, and audit/versioning infrastructure were pre-existing versus built from scratch by your team?

13. How is cost distributed across LLM inference, embeddings/retrieval, and cloud infrastructure in a typical multi-agent conversation, how do you monitor token/workflow costs (e.g., LangSmith, LangFuse), and what optimizations gave you the biggest savings?

14. How do you control and optimize LLM token costs in a multi-agent system (e.g., token budgets and routing simple vs. complex tasks between Haiku and Sonnet)?

15. How do you containerize, deploy, and network MCP servers separately from your LangGraph orchestration service (e.g., Docker, Kubernetes, streamable HTTP, VPC load balancer)?

16. What is the difference between AWS EKS, ECS, and Fargate, and why did your team choose EKS?

17. How does the LangGraph agent discover and connect to the MCP server inside an EKS cluster (e.g., Kubernetes ClusterIP internal DNS), and who consumes the MCP server?

18. How did you make your architecture and AWS compute choices (e.g., AWS Lambda for document processing vs. ECS Fargate for Q&A inference)?

19. How many years of hands-on experience do you have with AWS?

20. How are your LangGraph and FastAPI agentic services packaged and deployed in production on AWS (Docker, container registry, Kubernetes service)?

21. Do you have hands-on DevOps experience (e.g., Azure DevOps)?

22. Walk through your end-to-end CI/CD and environment promotion process across Dev, UAT, and Production (Git feature branches, PR reviews/tests, Docker image promotion, Azure Key Vault secrets, release approvals, and monitoring via Azure Application Insights and OpenTelemetry).

23. How would you deploy a new application version to 100+ active users with zero downtime and minimal risk (e.g., blue-green or canary deployment using Azure Container Registry and Application Gateway, backward-compatible DB migrations, smoke/health checks, gradual traffic shifting, and rollback)?

24. Have you directly set up and managed CI/CD pipelines (such as Azure DevOps) covering source control, automated testing, environment promotion, and release management?

25. How do you design and deploy stateful, long-running AI agents on stateless, time-limited serverless platforms like Azure Functions—covering separating agent logic from triggers, module-level graph compilation for warm reuse, and choosing synchronous HTTP triggers vs asynchronous triggers for long-running document/claim workflows?

26. How did you set up and manage CI/CD pipelines (source control, automated testing, environment promotion, and release management) for an enterprise AI Copilot platform?

27. What is a Kubernetes LimitRange, and why and when would you configure it in a shared cluster?

28. What is the difference between Kubernetes Vertical Pod Autoscaler (VPA) and Horizontal Pod Autoscaler (HPA), and when should you use each?

29. What are the container states in Kubernetes (Waiting, Running, Terminated), and what does each state mean?

30. What are the four Kubernetes Service types (ClusterIP, NodePort, LoadBalancer, ExternalName), and when do you use each?

31. What is a Kubernetes static pod, how does it differ from a regular pod, and what are its typical use cases?

32. Follow-up on inference optimization: How did you diagnose and reduce P95 latency from 1.8s to 1.5s in production (observability tools, log analysis, and code/workflow optimization)?

33. Follow-up on latency optimization: What motivated reducing inference latency, and how did you balance responsiveness with answer quality and reliability as user demand scaled?

34. How do you diagnose and reduce end-to-end latency in a FastAPI-based production RAG service (API logging, async execution, caching, timeouts/retries, and preprocessing optimization)?

35. How do you monitor and optimize infrastructure and token costs (CPU, GPU, memory, and Kubernetes node utilization) for AI models in production?

36. How do you handle concurrent user requests, horizontal scaling on ECS, and AWS Bedrock token/invocation quotas (throttling, controlled concurrency, and retries)?

37. Why did you choose AWS Bedrock over calling the Anthropic Claude API directly for an enterprise banking application?

38. How do you log errors and trace LLM/chain executions in production (e.g., Python logging and LangSmith integration via environment variables)?

39. What trace retention policy did you configure in LangSmith?

40. How do you securely store and manage credentials, usernames, and passwords in cloud deployments (e.g., using Azure Key Vault instead of hardcoding)?

41. How do you ensure HIPAA compliance and data security for patient records (authentication, RBAC, and encryption in transit and at rest)?

42. Have you worked with AWS and GCP cloud services (such as S3 and AWS Bedrock)?

43. Which AWS services would you use to deploy and operate an agentic AI / RAG architecture (compute, storage, vector search, LLM hosting, API gateway, authentication, and observability)?

44. Why use workflow orchestration across development, UAT, and production environments?

45. How did you handle LLM caching for latency and AWS Lambda for scaling, along with IAM authentication and encryption?

46. How did you containerize the FastAPI/RAG application with Docker and deploy it to AWS EKS (Kubernetes deployments, services, replica management, resource limits, environment variables, and liveness probes)?

47. What tools did you use for logging, monitoring, and observability in production (e.g., Datadog, Prometheus, Grafana)?

48. How would you scale the document ingestion pipeline if data volume increases 100x–1000x (e.g., Kafka, dead-letter queues, checkpointing, and Kubernetes pod autoscaling)?

49. How do you scale and protect an enterprise GenAI chatbot in production (load balancers, horizontal pod scaling, API gateway rate limiting/throttling, LLM concurrency management, Redis caching, circuit breakers, and monitoring throughput, latency, error rate, and token usage)?

50. What is AI infrastructure, and what are its core components (compute, networking, storage, power, and cooling) required to develop, train, and deploy large language models?

51. Why does an organization like JPMorgan conduct GPU and AI infrastructure market research, and how does it support capacity planning, cloud vs. dedicated infrastructure decisions, and cost management?

52. What is the per-request LLM token cost of your prior authorization pipeline, and how does model selection (e.g., Claude Haiku vs. Claude Opus) impact token cost and operational ROI?

53. How did you monitor application latency and alerts (such as requests taking longer than 10 seconds) using Prometheus and Grafana?

54. What is MLflow, and how do you use it to manage the machine learning lifecycle (experiment tracking, model versioning, and monitoring)?

55. What parameters, metrics, and LLM/agent telemetry (such as learning rate, batch size, agent execution time, end-to-end latency, token usage, and LLM cost) do you track in MLflow or logging?

56. When do you deploy workloads on AWS Lambda (serverless) versus EC2 instances, and how do minimum/maximum instance settings affect cold starts and scaling?

57. How do you monitor production ML models for data drift, concept drift, and model drift (e.g., using PSI and feature distribution checks) and decide when to retrain?

58. What is MLflow, and how do you ensure model reproducibility and controlled rollbacks in production (tracking hyperparameters/artifacts/random_state, model registry, and Docker image versioning)?

59. What is model serving in production (e.g., exposing real-time inference over an API)?

60. How do you troubleshoot failing or flaky API tests in Jenkins CI/CD (distinguishing environment/API key/DB connection issues, latency, parallel test data collisions, and low CPU/memory on Jenkins agents)?

61. Which API test suites do you run on every pull request versus in a daily/nightly regression pipeline?

62. How did you reduce real-time recommendation inference latency by ~31% (from 200ms to 140ms) using offline embedding pre-computation, Redis caching, HNSW tuning, batching, and asynchronous inference?

63. How are you managing token utilization and cost considerations when choosing between an agentic workflow and standard prompting with cloud LLMs?

64. What were your responsibilities with Amazon Athena (serverless infrastructure vs. defining external table schemas, storing datasets in S3 using Parquet, and optimizing SQL query performance)?

65. Was your production marketing attribution pipeline batch or real-time?

66. How did you deploy and serve your validated healthcare ML models in production (using FastAPI, Docker, and Kubernetes)?

67. Do you have experience working on production support for AI and data applications?

68. How did you implement model versioning, rollback, and data/prediction drift detection (using S3, PSI, and Amazon CloudWatch)?

69. How did you manage reliability across 50+ Airflow DAGs on AWS MWAA, reduce manual intervention by 80%, and calculate/justify your 99.9% pipeline uptime metric?

70. How do you monitor a production fraud detection model across model performance (with delayed fraud labels), data quality/drift, inference latency, and Kafka consumer lag, and automate retraining?

71. How do you manage end-to-end project progress, model/code version control, and recurring ML pipeline workflows?

72. What is your experience running ML/AI workloads on cloud and Kubernetes infrastructure, including artifact storage, separating training from inference, autoscaling, and monitoring token consumption and latency?

73. How would you enforce policies (e.g., branch protection, Harness policy gates, OPA Gatekeeper) to automatically block insecure Kubernetes configs—such as privileged containers, hardcoded secrets, or `:latest` tags—even if someone tries to bypass the CI/CD pipeline?

74. If an ML/LLM model takes 5 minutes to load on startup, how do you configure Kubernetes startup, readiness, and liveness probes to prevent premature container restarts and bad traffic routing?

75. How would you manage deployment, customer registration, heartbeat monitoring, diagnostic support bundles, and correlation-ID logging for an on-premises connector agent installed on customer servers?

76. How do you set up agent evaluation and observability using AWS-native services such as Amazon Bedrock Evaluations, AgentCore Observability, and CloudWatch?

77. If 10,000 concurrent users access your agent platform, which components will become bottlenecks first and how would you architect for scalability, resilience, and capacity planning?

78. When a new foundation model is released in AWS Bedrock, what is your end-to-end strategy for evaluating, testing, and safely rolling it out to production?

79. Production Incident Scenario: If the evaluation queue age/depth suddenly spikes and provider 429 errors surge in production, how would you triage the incident, protect other tenants, and stabilize the system?

80. During a throttling/queue-spike production incident, how would you safely update rate-limit and tenant-quota configurations in production (emergency change process vs. deployment) and execute a rollback if metrics degrade?

81. How does the timing of the most recent deployment (e.g., 1 hour ago vs. 2 days ago) influence whether you roll back during a production incident?

82. Can you describe your experience with production on-call support and how you approach incident triage, stakeholder communication, and post-incident root-cause follow-up?

83. What is your level of familiarity with MLOps and model training compared to DevOps-oriented deployment (Docker and Kubernetes)?

84. How do you deploy, scale, handle async long-running workflows, and monitor your FastAPI and agent services in production (Kubernetes/EKS, OpenShift, SQS, Step Functions, CloudWatch, Prometheus, Grafana, and LangSmith)?

85. How did you conduct load and stress testing, and how did you profile latency bottlenecks across LangGraph nodes and RAG retrieval stages (vector search, BM25, re-ranking)?

86. How do you optimize and control LLM costs when processing millions of documents?

87. How do you handle regulated data such as PHI when calling LLMs (BAAs, data masking, RBAC, TLS, and KMS encryption)?

88. What end-to-end GCP technology stack would you use for storage, distributed data extraction, orchestration, LLM inference, output validation, and monitoring?

89. How do you implement security, data masking, encryption at rest, and IAM (authentication, authorization, service account principals, and principle of least privilege) in GCP?

90. How did you improve Mean Time to Detect (MTTD) by transitioning from reactive pod-level monitoring to proactive correlated observability?

91. How did you measure and validate your API performance optimization, and how did you run integration/regression tests in CI/CD (e.g., Maven and TestNG inside GKE pods in Screwdriver CI)?

92. Who are the end users of your fraud detection application, roughly how many users does it support, and what engineering aspects (latency, reliability, availability, scalability) do you focus on?

93. How do you handle model versioning, experiment tracking (MLflow/Vertex AI), controlled promotion across Dev, UAT, and Prod environments, and post-deployment drift monitoring?

94. Have you worked with Terraform for MLOps infrastructure setup, state file management, and environment-specific deployments via GitHub?

95. How do you handle ongoing production maintenance, pipeline monitoring, and deciding when to retrain a model after observing drift or performance degradation?

96. Have you worked with AWS services (such as S3) for storing datasets and deploying ML models in previous projects?

97. How do you implement IAM access control, data security, model governance, deployment approvals, audit logging, and monitoring in your MLOps environment?

98. How would you configure workflow retries, fallback mechanisms, SLA-based monitoring, and recovery runbooks to prevent recurring Databricks job failures?

99. When should you use a Feature Store versus reading features directly from Delta tables?

100. How do you design end-to-end monitoring for multiple production ML models (model performance with delayed ground truth, feature drift, training-serving skew, infrastructure health, and prediction traceability)?

101. What Azure and Databricks monitoring and pre-inference validation steps did you implement to track feature freshness, infrastructure health, and API prediction latency?

102. What backend framework, agent orchestration, observability tooling (OpenTelemetry), and LLM gateway/fallback strategy did you use in your GenAI application?

103. How do you write automated unit and integration tests in a sandbox to validate incremental ingestion, document hash changes, embedding updates, and retrieval freshness?

104. What were your responsibilities versus those of the data engineering, cloud platform, and security teams when deploying and operating the multi-agent system?

105. When do you choose Cloud Run versus GKE (Kubernetes) for hosting agent orchestrators and MCP servers?

106. Walk through your end-to-end GitLab CI/CD pipeline, Docker image tagging (Git commit SHA), Artifact Registry publishing, staging deployment, and blue-green/revision-based rollout and rollback on Cloud Run.

107. Which parts of the CI/CD pipeline and automated test suite (GitLab CI YAML, Pytest cases) did you personally maintain?

108. How do you host and orchestrate the ADK multi-agent system on Cloud Run with FastAPI?

109. When would you choose Cloud Run versus Google Kubernetes Engine (GKE) for hosting your ADK orchestrator and MCP services?

110. Walk through your end-to-end GitLab CI/CD pipeline, automated testing, Docker image tagging, Artifact Registry publishing, and Cloud Run staging-to-production rollout and rollback strategy.

111. Which parts of the CI/CD configuration and automated pytest suite did you personally build and maintain?

112. How do you use Vertex AI Pipelines, custom training jobs, Model Registry, Endpoints, Batch Prediction, and Model Monitoring across the entire ML lifecycle?

113. What metrics do you monitor and alert on across ingestion, streaming processing, and model inference, and which monitoring tools (Cloud Monitoring, Prometheus, Grafana, Triton) do you use?

114. How do you monitor model quality and detect degradation in production when fresh incoming emails do not have real-time ground-truth labels?

115. What AWS architecture and services (such as AWS Bedrock, S3, and Data Management Service) did you use to host and connect your LLMs, agents, and MCP tools?

116. How do you evaluate the success of an AI agent in production in terms of correctness, latency, and cost?

117. How do you plan and safely execute an AWS EKS Kubernetes cluster upgrade from lower environments to production (including backups, control plane, node groups, cordon/drain, and add-ons)?

118. How do you monitor a Kubernetes cluster during and after an upgrade, and what tools and metrics do you use to detect and troubleshoot issues?

119. Give examples of AWS IAM misconfigurations that can lead to privilege escalation, and explain how you prevent and monitor for them.

120. How would you automate and scale IAM role creation and ongoing permission auditing when onboarding 10 to 20 new applications?

121. What is your experience with Istio service mesh for traffic management, mTLS security, canary deployments, observability, and sidecar performance tuning?

122. How would you design and automate a repeatable, scalable multi-account VPC architecture using Terraform modules?

123. How do you design the subnetting and IP allocation strategy across environments and availability zones in a multi-account AWS environment?

124. When should you use AWS Resource Access Manager (RAM) in a multi-account architecture versus keeping network resources isolated per account?

125. How do you generate, publish, and distribute test execution reports (such as Allure and Playwright HTML reports) in your CI/CD pipeline with Jenkins?

126. What is your Git branching, pull request, and peer code review workflow for maintaining test automation scripts?

127. What data volumes, file sizes, and traffic scale does your enterprise RAG pipeline handle?

128. How do you scale your FastAPI RAG services and handle long-running document ingestion jobs using load balancing, Kubernetes Horizontal Pod Autoscaling (HPA), and asynchronous background processing?

129. Which AWS services do you use in your event-driven RAG ingestion and inference architecture (such as API Gateway, S3, SNS, SQS, EKS, and Bedrock)?

130. How do you use Amazon SQS (including Dead Letter Queues) in your ingestion pipeline, and can it handle millions of files?

131. What experience do you have with Azure services for AI and cloud architectures (such as Azure AD, Azure Monitor, ADLS, Azure OpenAI, AKS, Service Bus, Event Hub, and Key Vault)?

132. How do you handle near-real-time event streaming versus asynchronous message processing in your RAG pipeline (for example, using Amazon Kinesis versus SQS with Lambda or containerized workers)?

133. How do you implement observability, distributed tracing, centralized logging, and LLM token/cost monitoring in production RAG systems (using tools like Prometheus, Grafana, ELK, LangSmith, and TruLens)?

134. Walk through your end-to-end MLOps lifecycle architecture across data/feature pipelines, model training, experiment tracking, CI/CD, serving, monitoring, and automated retraining.

135. How do you monitor data drift and model decay in production (using metrics like PSI and KS test), and how do you handle delayed ground truth labels in fraud detection?

136. How do you implement CI/CD, automated testing and schema validation (Pytest, Great Expectations), champion/challenger promotion in SageMaker Model Registry, gradual traffic shifting, and rollback strategies for ML models?

137. How do you profile and optimize end-to-end latency (p95/p99) and scale a FastAPI-based RAG service in production (using Locust load testing, top-k tuning, async non-blocking I/O, connection pooling, parallelization, and Kubernetes auto-scaling)?

138. What is your level of experience and proficiency across AWS, Azure, and GCP?

139. Can you describe your experience working on an AWS environment provisioning platform?

140. Are you familiar with AWS services such as SNS and STS?

141. Are you involved in Salesforce deployments, and which DevOps/CI/CD tools (such as Copado) do you use?

142. Have you worked with Azure Kubernetes Service (AKS), how do you configure pods and deployments, and how do microservices communicate asynchronously (e.g., via Azure Service Bus)?

143. Have you worked with Azure Kubernetes Service (AKS), how do you configure pods and deployments, and how do you use Azure Service Bus for asynchronous microservice communication?

144. How do you translate business outcomes into measurable technical metrics (latency, error rates, throughput, LLM accuracy), monitor with AWS CloudWatch, deploy via Jenkins/GitHub Actions/Docker/Kubernetes, and enforce security with OAuth2/JWT and AWS IAM?

145. How do you configure CI/CD deployment gates with JUnit, Mockito, and Maven in Jenkins, and does achieving high unit test coverage (e.g., 90%) guarantee code quality?

146. How do you implement observability across microservices using structured logs with correlation IDs, distributed tracing, and metrics such as P95/P99 latency, request volume, and error rates?

147. Describe your cloud and DevOps experience across AWS (EKS, Lambda, API Gateway, DynamoDB) and Azure (AKS), CI/CD pipelines (Jenkins, GitHub Actions), Docker, Kubernetes, and scaling strategies.

148. How do you choose between rolling deployments and blue-green deployments in Kubernetes, and how did a rolling deployment protect your payment microservice when new pods failed health checks?

149. How do you configure Horizontal Pod Autoscaling (HPA) in Azure Kubernetes Service (AKS) for fluctuating traffic, and which metrics do you monitor during load testing?

150. What is the cost breakdown of your multi-agent/RAG system in production, how do you optimize inference and token costs (e.g., context optimization, model routing, semantic and prompt caching), and how do you track token consumption and latency per agent (e.g., via CloudWatch)?

151. Is your GenAI application running in production, how many users does it serve, and what monitoring, alerting, and observability tools do you use to track API concurrency, retrieval latency, and LLM response latency (e.g., LangSmith, Prometheus, Grafana, OpenTelemetry, CloudWatch)?

152. How do you track and monitor LLM token usage (TPM/RPM), invocation counts, and latency in AWS Bedrock (e.g., CloudWatch metrics and Bedrock usage analyzer)?

153. What AWS services have you worked with (e.g., Lambda, EC2, Elastic Beanstalk, S3, load balancing)?
