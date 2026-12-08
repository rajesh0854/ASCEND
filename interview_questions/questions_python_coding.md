# Python & Coding Questions

Total unique questions: **98** (from 131 extracted mentions across 159 transcripts)

---

1. How would you write a Python hyperparameter-tuning experiment script (without AI assistance) to sweep candidate publisher trust weights, override the ranking configuration, run the evaluation pipeline, and recommend the optimal weight based on relevance improvement vs. regressions?

2. Implement unit and integration tests in Python for the NBA scoreboard project covering all 9 contract rules so that all 4 identified defects produce failing assertions, without fixing the underlying application code.

3. Implement a Python function `minimum_deletions(nums)` that takes a list of integers and returns the minimum number of deletions required so that no two adjacent elements are equal, achieving O(n) time and O(1) space complexity.

4. Have you used Python asyncio in your AI/LLM workflows, and how did you apply it for concurrent evaluations or inference?

5. Why did you choose Python and FastAPI for your backend services, and how did you use boto3 and the Python MCP SDK (FastMCP)?

6. How did you use Python and Pydantic models to build a normalization layer for inconsistent legacy data formats (XML vs. JSON, differing schemas, nulls, timestamps)?

7. Predict the output of a Python snippet running two coroutines concurrently with asyncio.gather and await, and explain how the event loop schedules their execution.

8. Refactor a Python class using explicit getter/setter methods (e.g., get_price) to use @property and a property setter with encapsulation (_price) and negative-value validation, and explain why @property is preferred.

9. Predict the output and exception behavior when accessing a missing dictionary key using dict.get() versus square-bracket indexing (dict[key]), and explain why.

10. Explain what error (ValueError) occurs when assigning a mutable default value such as an empty list ([]) to a field in a Python @dataclass, why Python disallows it, and how to fix it using field(default_factory=list).

11. Predict the output of a Python snippet using a custom metaclass inheriting from type and overriding __new__, and explain when __new__ is invoked during class creation.

12. Live debugging task: Debug a failing unit test (AssertionError on total_matches) in a GameManager class where draw outcomes were excluded from total match counts, and handle edge cases (missing player IDs, win rate calculation, invalid outcomes, duplicate records).

13. Live coding task: Implement add_match_results and get_average_score_by_outcome methods in the GameManager class (validating registered players, grouping scores by Outcome, and computing averages) so all unit tests pass.

14. Live coding: Write a Python function to find the first non-repeating character in a string, and follow-up: modify it to return the index/position of that character (or -1/None if none exists).

15. Live coding: Write a Python function to check whether a string of parentheses/brackets is valid (properly matched and closed in the correct order) using a stack.

16. Live coding: Given the root of a binary tree and a target_sum, write a Python function (e.g., using DFS) to return True if a root-to-leaf path exists whose node values sum to target_sum, and False otherwise.

17. Debug a failing `get_balance` function in a banking transaction codebase where an assertion error occurs because withdrawals are not being deducted from the account balance.

18. Write a Python function to calculate the average transaction amount per account ID, treating deposits and withdrawals equally and excluding accounts with no transactions.

19. Write a Python function to compute total transaction fees per account chronologically (first 3 transactions free, then $1 per deposit and $2 per withdrawal, excluding accounts with no transactions). Follow-up: Why did you compute fees in a single pass with separate count and fee dictionaries instead of a two-loop approach like the average calculation?

20. Write a Python function to return a sorted list of suspicious account IDs that have at least 3 withdrawal transactions of amount >= 50 within any 60-second window.

21. How do you integrate Microsoft Entra ID authentication (OAuth 2.0, OpenID Connect, JWT validation, and RBAC) into a FastAPI application?

22. Write a Python program using standard input and built-in modules (`sys`, `json`) to parse CSV lines into a nested 2D list (including headers) and output formatted JSON with 2-space indentation.

23. When would you use pandas versus a distributed processing framework (such as PySpark) for reading datasets?

24. How would you design and secure Python FastAPI endpoints for document and agent requests (Pydantic validation, exception handling, OAuth 2.0 / JWT, and API Gateway rate limiting)?

25. How did you build the Python wrapper service (using Python SDK and boto3) to handle LLM invocation, prompt construction, inference parameters, response parsing, and exception handling?

26. Live Coding (Sort Colors / Dutch National Flag): Write a Python function to sort an array of 0s, 1s, and 2s in-place in O(n) time without using built-in sort, and explain why mid is not incremented when swapping with high.

27. Live Coding / Testing (test.py): Debug and complete an HTTP POST request test in test.py that validates cosine similarity (np.dot(a, b) / (norm(a) * norm(b))) using test client fixtures.

28. In NumPy/vector similarity testing, what is the difference between 2D vectors and 3D vectors?

29. From a Python/FastAPI backend perspective, how do you handle concurrent requests efficiently (stateless services, async programming, connection pooling, profiling slow functions, and avoiding blocking operations)?

30. Debug and update the Python refund pipeline and evaluation code (`pipeline.py`, `eval.py`, and test cases) to fix line-item refund calculation, final-sale policy enforcement, payment timeout reconciliation, idempotency/concurrency handling, and refund transaction validation.

31. Debug and fix a nested group inheritance bug in a Python RBAC policy engine (get_user_groups) so users inherit roles from parent groups (member_group_ids), and explain the root cause.

32. Is your parent-group graph traversal implemented as BFS or DFS, and what are its time and space complexities (O(V * E) time and O(V) space)?

33. Implement get_effective_permissions(user_id) in Python (the reverse of can_access) to return sorted resource IDs grouped by read, write, and admin actions, handling unknown/empty users and regex-based permission matching.

34. What is the difference between shallow copy and deep copy in Python/pandas, and trace the output of a shallow vs. deep copy snippet?

35. Why does using a mutable object (like a list) as a default function argument in Python cause bugs, and how do you fix it?

36. Compare list, tuple, set, and dict in Python in terms of ordering, mutability, duplicate allowance, and use cases.

37. How does exception handling (try/except/else/finally) work in Python, and when should you implement a fallback inside an except block?

38. How do you define and use Abstract Base Classes (ABC and @abstractmethod) in Python, and give a real-world example?

39. What exception is raised when instantiating a Python subclass (MLModel) that inherits from an abstract base class without implementing its abstract predict method?

40. Explain inheritance and method overriding in Python OOP.

41. Explain Python decorators, *args vs. **kwargs, parameterized (3-level) decorators, @functools.wraps, and practical examples like retry with exponential backoff and latency logging.

42. What are type hints in Python and why are they used?

43. Write/explain a Python approach to detect or remove duplicate claim IDs (using set or pandas) and analyze its time and space complexity.

44. Compare multi-threading, multi-processing, and asyncio in Python, and explain which is best for concurrent LLM API calls versus CPU-bound workloads.

45. How do you process a very large JSON/JSONL file in Python without exhausting memory (e.g., line-by-line streaming, chunking, or generators with yield)?

46. Compare dynamic arrays (ArrayList / Python list) and LinkedList in terms of random access time complexity, insertion at the beginning/middle, and pointer memory overhead.

47. What is the difference between a general tree and a Binary Search Tree (BST)?

48. Live coding: Find the kth smallest element in a Binary Search Tree (BST) in Python using in-order traversal, dry-run an example, and analyze its time and space complexity.

49. Optimize the kth smallest element in a BST solution to stop early (via iterative stack traversal or a counter without storing the full result array) to achieve O(h + k) average time (O(log n + k) if balanced) and O(h) space, and discuss the skewed BST worst case.

50. Implement a class using run-length encoding that generates the nth element of a look-and-say sequence starting from "1", and memoize previously generated sequences.

51. How do you handle edge cases (e.g., n <= 0), optimize character lookups and StringBuilder appends, and what is the time and space complexity of your sequence generator?

52. Refactor the sequence generator into a reusable stateful class (separate from main) that serves multiple out-of-order requests by reusing cached results, and explain its state and methods.

53. Write a Python function to convert an integer between 0 and 999,999 into English words, raising a ValueError for out-of-range inputs.

54. How would you refactor and scale your integer-to-words solution to support millions, billions, trillions, and negative numbers?

55. What is the time and space complexity of your integer-to-words conversion algorithm (including why log_10(n) is equivalent to O(log n))?

56. Implement a parking system class in Python that manages available spaces for three car types (1=large, 2=medium, 3=small) via addCar(carType).

57. What are the time and space complexities of your parking system implementation, and what unit tests would you write for it?

58. Write a Python function to rotate an n x n matrix 90 degrees clockwise in-place without allocating another n x n matrix.

59. Walk through a dry run of your in-place matrix rotation on a 3x3 matrix (transpose followed by reversing each row) and discuss alternative approaches.

60. What unit test cases would you write for rotate_matrix, and implement a unittest.TestCase test verifying that four 90-degree rotations restore the original matrix?

61. In PySpark (or Pandas), how do you filter a DataFrame to select rows where salary > 5000 and display the results?

62. In PySpark, what is the purpose of the lit() function when adding a constant-value column (such as city) via withColumn(), and which module is it imported from?

63. How do you execute a SQL query (such as filtering employees with salary > 5000) against a PySpark DataFrame using a temporary view and spark.sql()?

64. How did you integrate FastAPI, Pydantic request validation, and asynchronous LangGraph agent workflows with your MCP server?

65. Live Python coding assessment: Load a tabular dataset (18 columns) using pandas, inspect the dataset info and target label distribution (`value_counts(dropna=False)`), split into training and validation sets (`train_test_split`), build a preprocessing and modeling pipeline, and generate predictions.

66. How do you handle a dataset in Python/pandas when it becomes too large and exceeds available RAM?

67. Debug and fix an asynchronous Python tool-execution function using `asyncio.gather` so that concurrency is bounded (e.g., max 2 concurrent calls) and results are returned in the original input order rather than completion order.

68. Given an asynchronous Python function running multiple AI agent tool calls with asyncio, identify the concurrency and result-ordering bugs (unbounded parallel calls overloading the backend and out-of-order results when appending on completion) and fix the code to cap concurrency (e.g., max 2 calls) and preserve input order using asyncio.gather.

69. How comfortable are you with Python in your day-to-day ML and platform engineering work?

70. Write a Python function that takes a list of email addresses and a list of allowed domains and returns only the emails belonging to the allowed domains (case-insensitive).

71. How would you update your Python email-filtering function to handle empty strings and validate proper email formatting using regular expressions?

72. Review an existing Python ML spam-classification codebase (DataLoader, TextProcessor, SpamClassifier) and identify bugs, TF-IDF train/test data leakage, evaluating on training data instead of test data, API misuse (LogisticRegression coef_ vs feature_importance), logging/emoji issues, exception handling, and unused imports.

73. How do you programmatically invoke a foundation model on AWS Bedrock using Python and boto3?

74. Write a Python function using the re module to redact sensitive information (email addresses and phone numbers) from log text.

75. Write unit test cases in Python to test the sensitive-data redaction function across cases such as multiple emails/phone numbers and custom replacement strings.

76. Write a Python function using regex (re.sub) to redact sensitive information such as email addresses and phone numbers from log text, supporting an optional custom replacement string.

77. Write additional test cases (covering multiple emails, multiple phone numbers, and custom replacement strings) to validate the Python log redaction function.

78. Write a program to swap the values of two variables (for example, A = 40 and B = 100) without using a third temporary variable.

79. Design and implement an algorithm to find a valid path for a robot moving only right or down from the top-left corner (0,0) to the bottom-right corner of a 2D grid containing blocked/off-limit cells.

80. Why would you choose Depth-First Search (DFS) with backtracking over Breadth-First Search (BFS) for finding a single valid path in the robot grid problem?

81. Walk through your robot pathfinding code on a sample 2D grid (such as a 4x4 grid with blocked cells) and explain how memoizing failed cells avoids redundant recursion.

82. What are the time and space complexities of your memoized DFS robot pathfinding solution?

83. Why is backtracking necessary in the robot grid pathfinding algorithm, and what happens without it?

84. Do you have experience programming in Python?

85. What are the differences between Django, Flask, and FastAPI, and when do you use each framework?

86. How do you structure and implement an independent Python microservice using FastAPI and Pydantic (separating routing, business logic, database access, schemas, and config)?

87. Design and write out the repository/folder structure for a Python FastAPI and LangGraph agentic RAG application (covering API routes, auth, schemas, agents, graphs, RAG modules, LLM/prompts, tests, Docker, and Kubernetes manifests), and explain the request flow across files.

88. Design and write out the repository/directory structure for a Python FastAPI and LangGraph agentic RAG application (covering API routes, auth, schemas, agents, graphs, RAG modules, LLM/prompts, tests, Docker, and Kubernetes manifests), and explain the request flow across files.

89. Live coding (Java): Write a function that takes a retail website sentence and applies a 20% discount to any dollar-prefixed prices present (handling multiple prices, commas, cents/decimals, BigDecimal half-up rounding to 2 decimal places, and no-price inputs).

90. Live coding follow-up: How would you refactor the price-discounting function for future extensibility (configurable discount rate, explicit no-price handling, separating parsing/calculation/formatting), and what are the trade-offs between passing the discount rate as a parameter versus reading it from configuration?

91. Live coding follow-up: How would you extend the price-discounting function to support multiple currencies and international locales (handling different currency symbols, decimal separators, and currency-specific rounding rules)?

92. Live coding (Java): Given a list of transactions (customer ID, amount, timestamp), write a function to filter out duplicate transactions where two transactions belong to the same customer, have the same amount, and occur within 60 seconds of each other.

93. Live coding follow-up: How can you replace nested maps with a composite key (e.g., a TransactionKey record) for lookup, and how do you avoid mutating the original transaction list?

94. Live coding follow-up: What is the time complexity of your transaction deduplication solution (O(n log n) due to sorting), and how can you optimize it to O(n) average time if the transactions are already ordered by timestamp?

95. Live coding (Java / Spring Boot): Design and implement a REST controller (POST /evaluate) with request/response models (UseCaseRequest, UseCaseResponse, ReadinessStatus enum: READY/REVIEW/HOLD, and StatusDetail records) to evaluate AI use case readiness.

96. Live coding follow-up: How would you write unit tests for the evaluate endpoint covering READY, HOLD, and REVIEW scenarios?

97. Implement a Tic-Tac-Toe move-selection algorithm for a 3x3 board (starting with a baseline empty-cell lookup, then implementing a rule-based Win -> Block -> First Empty strategy with an is_winner helper checking rows, columns, and diagonals).

98. Walk through your Tic-Tac-Toe simulation code line by line and debug why an incorrect move is returned and why the board state gets mutated during move simulation (fixing the undo-move assignment).
