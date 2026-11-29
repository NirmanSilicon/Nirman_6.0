# User Query Analysis: "Improve ML model"

## Identified Gaps
1. The request "improve ML model" is underspecified: no model type, no definition of improvement, no current baseline, no constraints, and no repository/context provided.
2. Without those details, any specific recommendation would be guesswork rather than an actionable plan.

## Required Clarifications
1. What kind of model is this (classification, regression, NLP, vision, tabular, etc.)?
2. What does "improve" mean here: accuracy, latency, throughput, memory, robustness, training cost, interpretability?
3. What is the current baseline and target: metrics, dataset size, data format, train/eval pipeline.
4. What constraints apply: hardware, latency SLA, dependencies, existing codebase, allowed changes.

## Immediate Next Action
Ask the user for the above details before suggesting techniques.

## Tentative Improvement Categories (to use after clarification)
1. Data: quality, leakage checks, augmentation, balancing, feature engineering.
2. Model: architecture choice, capacity, regularization, ensembling, distillation.
3. Training: loss, optimizer, schedule, cross-validation, hyperparameter search.
4. Evaluation: metric selection, error analysis, held-out validation, calibration.
5. Deployment: quantization, pruning, inference batching, caching, profiling.

## Plan
1. Reply with a short list of clarifying questions.
2. Once answered, propose a focused improvement plan tied to the actual goal and constraints.
3. If code is available, review the model/training pipeline before recommending changes.
