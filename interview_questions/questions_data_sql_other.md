# Data Engineering, SQL & Other Technical Questions

Total unique questions: **115** (from 142 extracted mentions across 159 transcripts)

---

1. When an optional field like `venue` is missing or null in incoming JSON game records, how should you handle it—would you drop the entire record or retain the rest of the information?

2. How do you normalize, hash, deduplicate, and store previously analyzed vs. unseen error messages in persistent storage (e.g., DynamoDB) for fast lookup and similarity retrieval?

3. Walk through the step-by-step OAuth 2 / OpenID Connect authentication and JWT token issuance flow when an employee uploads a document, including how the identity provider verifies credentials, MFA, roles, and access policies internally.

4. How is transport-layer security (HTTPS/TLS handshake, certificate validation against a trusted CA, and session key encryption) established between the frontend banking client and the backend Spring Boot API?

5. What vector databases, relational databases, and data platforms (e.g., Amazon OpenSearch, PostgreSQL/pgvector, Snowflake, Databricks) have you worked with?

6. What does your core and cross-functional team structure look like, and how are architecture/model decisions made with your solution architect?

7. Are you flexible to work beyond regular hours or support occasional overnight activities for critical releases or production incidents?

8. What databases and storage systems would you choose for a healthcare customer-support AI architecture (structured customer/benefit data, unstructured call recordings/documents, vector embeddings, and conversation history/metadata)?

9. What is the difference between PII and PHI data, and how do you identify them in healthcare systems?

10. What kind of text and metadata structure did the finance documents contain in your use case (e.g., current and previous project IDs)?

11. How do you extract and structure data from relational source systems (e.g., Oracle, MySQL) and enrich chunks with document/section contextual metadata during ingestion?

12. What tools and technologies (such as SQL, Python, Tableau, and Power BI) do you use to collect and analyze data, build forecasting models, perform TAM/SAM sizing, and present findings to leadership?

13. Which IDEs and AI coding tools (such as VS Code, Cursor, or Codex) do you use for development?

14. How did you use Apache Kafka (brokers, producers, consumers, and topics) for real-time streaming data ingestion in your previous project?

15. What databases and data formats (such as SQL Server, JSON payloads from Kafka, and MongoDB) have you worked with?

16. Write a SQL query to deduplicate reversed product pairs (e.g., (ABC, BCD, 350) and (BCD, ABC, 350)) keeping only the first occurrence by id using LEAST, GREATEST, and ROW_NUMBER().

17. In a SQL LEFT JOIN, how does placing filter predicates in the WHERE clause versus the ON clause change execution order and the returned rows?

18. Compare DELETE and TRUNCATE in SQL (DML vs. DDL), how they operate internally on rows vs. data pages/metadata, and why TRUNCATE is classified as a DDL command.

19. Explain the difference between fact tables and dimension tables in a data warehouse, and what a factless fact table is.

20. What negative test cases, boundary value combinations, and HTTP status codes (400, 401, 403, 405, 409, 429) should be covered in API testing?

21. Walk through an OpenAPI 3.0.4 specification and identify its endpoints, schemas, enum values, and expected response status codes.

22. Why is asserting only the HTTP status code (e.g., 200 OK) insufficient in API testing, and why must you also validate response payloads and database state?

23. Explain the Java Collections Framework architecture (interfaces, implementations, and algorithms, including ArrayList, LinkedList, HashMap, and HashSet).

24. How did you use SQL in Amazon Redshift and Athena to extract and aggregate historical customer and marketing interaction features?

25. How did you use A/B testing and causal inference to validate whether your marketing attribution and mix model insights translated into actual business impact?

26. How comfortable are you with Python and SQL Server, including writing SQL queries?

27. What types of semi-structured data (such as JSON events, application logs, and nested records) did you work with in your data pipelines?

28. How did you perform exploratory data analysis (EDA) before building your demand forecasting and anomaly detection models?

29. Which storage layer or database did you use to store semi-structured data?

30. How did you handle missing credit utilization values, incomplete repayment histories, and inconsistent loan status information in your dataset without introducing bias?

31. How many years of experience do you have with Power Platform, specifically Model-driven apps and Power Automate flows?

32. What is the difference between a Model-driven app and a Canvas app in Microsoft Power Apps?

33. How do Model-driven apps and Canvas apps integrate with external data sources such as SharePoint?

34. What are Collections in Power Apps Canvas Apps, and how do you use functions like Collect and Clear to store, update, and clear data?

35. What is the difference between Patch and SubmitForm in Power Apps, and when would you use each for creating or updating Dataverse records?

36. How do you invoke a Power Automate flow from a Power App and pass input parameters such as a record ID?

37. What is your experience with Microsoft Fabric and Power BI?

38. How do you diagnose and optimize performance issues in Power BI reports (e.g., DirectQuery vs. Import mode, DAX calculations, filter context, Fabric Lakehouse migration, and dataset refresh time)?

39. How would you design the database schema and many-to-many mapping model to synchronize internal user/cardholder credentials with multiple partner systems?

40. Have you worked at the TCP/socket layer, how do you verify application-level health and keep persistent TCP connections alive (e.g., WebSocket/TLS ping-pong heartbeats, OS TCP keepalive), and what causes silent TCP connection drops?

41. Have you worked with physical access control devices, external hardware, or IoT systems on Linux?

42. Which storage services and databases (such as S3 and DynamoDB) did you use for input datasets, job status tracking, and evaluation outputs in your ML evaluation system?

43. In the GenAI batch evaluation service design, what metadata and fields should be stored in the DynamoDB job record versus S3?

44. In which previous projects did you use PySpark, and how did you use it for large-scale data processing and feature engineering (e.g., joining transaction records and computing rolling 7-day and 30-day features on Azure Databricks and Blob Storage)?

45. When do you choose PySpark versus Pandas in your data processing and ML workflows?

46. Why did you choose Neo4j over Amazon Neptune for modeling entity relationships to enrich your RAG pipeline?

47. How did you split state management between Redis (caching, session state, short-term memory) and DynamoDB (durable agent checkpoints and workflow state)?

48. What database/event indexes or telemetry attributes did you index for querying infusion pump operational events and alarms?

49. What is your hands-on experience with React and Next.js (such as App Router and customer-facing portals)?

50. Describe a database deadlock issue you encountered under concurrent transactions (in DB2 and PostgreSQL) and how you resolved it.

51. How comfortable are you owning React and TypeScript frontend tasks, and how does your backend experience inform your frontend architecture and debugging?

52. When do you choose PySpark over Python/pandas for data processing and ML workflows?

53. How do PySpark and Python/pandas differ in terms of lazy evaluation and distributed execution?

54. Does PySpark support in-memory processing, and how does memory management across Spark executors (including caching/persisting) compare to pandas?

55. What is Databricks Unity Catalog, and how does its three-level namespace (catalog, schema, table) and centralized governance differ from workspace-level metadata management?

56. Introduce yourself and describe your current role and responsibilities as a Senior ML Engineer.

57. What was your specific ownership in the project compared to the data engineering, cloud platform, and security engineering teams?

58. Introduce yourself and walk through your experience across data science, ML engineering, and ML platform engineering.

59. What role do Cloud Dataflow and Apache Beam play in your real-time streaming ingestion and feature engineering pipeline?

60. How is your team structured, what Agile/Scrum processes do you follow, and how do you collaborate with data scientists, data engineers, and product owners during sprint planning?

61. Introduce yourself and describe your background in Azure/AWS cloud platform engineering and DevOps/DevSecOps.

62. Introduce yourself and describe your background and responsibilities as a security engineer.

63. What is the difference between data tokenization and data redaction, and when would you use one over the other?

64. Explain the difference between authentication and authorization.

65. What is the difference between data redaction and tokenization, and how does tokenization protect sensitive data while remaining reversible?

66. What is the difference between authentication and authorization?

67. What is Server-Side Request Forgery (SSRF), why is it especially dangerous in cloud-hosted applications, and how do you prevent it?

68. What aspects do you validate during API testing, including status codes, response bodies, headers, database updates via SQL, and positive/negative scenarios?

69. What does HTTP status code 429 mean?

70. How do you perform mobile test automation across Android and iOS using tools like Appium, emulators, real devices, and BrowserStack?

71. How do you capture a screenshot in Selenium WebDriver?

72. What are the different types of locators in Selenium, and in what priority order do you prefer using them and why?

73. How do you switch to an iframe/frame, return to the parent frame, and return to the main page in Selenium?

74. What is UAT/pilot testing with a small group of real users before a full production rollout, and what is its objective?

75. What types of data sources (structured, semi-structured, unstructured files, relational databases like SQL Server/PostgreSQL, and internal APIs) do you ingest into your RAG pipeline?

76. What is your team structure, and which Salesforce modules or clouds is your team responsible for?

77. How comfortable are you with Salesforce custom development using Apex, Lightning Web Components (LWC), and external integrations?

78. Have you explored Salesforce Revenue Cloud, and how does it differ from Salesforce CPQ?

79. What Salesforce certifications do you hold, and what are your future career goals?

80. Which relational databases and ORM tools do you use for application data and document metadata in your Python services (e.g., PostgreSQL, SQL Server, SQLAlchemy)?

81. What is your experience with Node.js, React, and frontend integration, and how does Node.js's event-driven non-blocking I/O model work?

82. How do you structure a Spring Boot application using MVC layered architecture (Controller, Service, Repository) and handle DTOs versus entities?

83. How does @Transactional manage database transactions as a single unit of work in Spring Boot, and what performance issues arise if you include a slow remote API call inside a @Transactional` method?

84. Describe your experience with React and TypeScript, including reusable component design, state management with hooks and Redux, lazy loading, and Cypress testing.

85. How do you diagnose and prevent unnecessary re-renders in React (using DevTools Profiler, state colocation, React.memo, and useCallback), and why should memoization be applied selectively?

86. What is the trade-off between read and write performance when adding SQL indexes, and what query optimization strategies (e.g., CTEs, filtering before joins) do you use beyond indexing?

87. How have you troubleshot PostgreSQL performance issues using SQL execution plans, pagination, query tuning, and connection pooling?

88. How do you tune database connection pooling parameters (e.g., HikariCP maximum pool size, connection timeout, and connection lifetime)?

89. Once you isolated an SLA breach to a slow PostgreSQL query, how did you use EXPLAIN ANALYZE, filter/join column inspection, and indexing to verify the execution plan and bring query latency back within the SLA?

90. Which new JDK 21 and Spring Boot 3.5 features have you worked with recently (such as virtual threads, pattern matching, and records), and where do you use Java records in your codebase?

91. Which Spring Boot modules have you used (e.g., Spring Data JPA, Spring Security, Spring AOP, Spring Web, Actuator, Spring Boot Test), and how do you configure Spring Security and Actuator?

92. Which React version and primary databases (SQL vs. NoSQL) are you currently using in your projects?

93. Describe how you redesigned a Snowflake data ingestion pipeline (using Spring Boot microservices, S3 event notifications, SQS, Parquet/Avro schema inference, and Snowpipe) with a common contract and per-source conversion adapters to eliminate per-source ingestion code duplication.

94. Walk through your experience with Snowflake and data ingestion pipelines (handling schema evolution/dynamic DDL, Snowpipe, micro-partitioning, multi-cluster warehouses, time travel, fail-safe, and zero-copy cloning).

95. What is the difference between const, readonly, and static variables in C# / .NET?

96. How do try, catch, and finally blocks work in exception handling, and when does the finally block execute?

97. What is the difference between throw and throw ex inside a catch block, and can you throw an exception from within a try block?

98. What is LINQ in .NET and what are its common use cases?

99. What is the difference between deferred execution and immediate execution in LINQ?

100. What are common LINQ methods (e.g., First, FirstOrDefault, Single, SingleOrDefault, Distinct, Take, Skip, aggregate functions), and what is the difference between Single() and First()?

101. Explain the MVC (Model-View-Controller) architecture and the request lifecycle in ASP.NET.

102. What are the types of routing in ASP.NET (traditional/conventional routing vs. attribute routing)?

103. What is model binding in ASP.NET?

104. What is the difference between Promises and Observables, and how do synchronous vs. asynchronous operations (async/await) differ?

105. How do the useState and useEffect hooks work in React?

106. What is SQL injection and how do you prevent it (e.g., parameterized queries, stored procedures, ORMs)?

107. Write a SQL query to find the third highest salary from an employees table, and discuss handling duplicates and large datasets (e.g., RANK/DENSE_RANK/ROW_NUMBER, TOP/DISTINCT, OFFSET/FETCH).

108. How do you refactor and optimize slow SQL stored procedures (analyzing execution plans, indexing strategy, avoiding nested queries/excessive UDFs/EXISTS, normalization, pagination)?

109. What is your experience with Snowflake for data processing and ETL, and what are Time Travel and Stages in Snowflake?

110. What is the @Component annotation in Spring Boot, and how would you inject TradeService into RetailTradeService to fetch and return all trades?

111. Implement a method using the Java Stream API to look up a single trade by tradeId, and explain why == fails compared to .equals() for Integer objects.

112. Which terminal operator would you use in the Stream API lookup (e.g., findFirst), and how should duplicate tradeIds be handled?

113. Which Java data structure would you choose to store loaded customer data for fast thread-safe lookups (ConcurrentHashMap vs. immutable private final HashMap), and how do you enforce immutability?

114. How do Inversion of Control (IoC) and Dependency Injection work in Spring Boot, and what are the three types of dependency injection?

115. How do you implement the Singleton design pattern versus an immutable class in Java, and how does it relate to Spring bean scopes?
