# Academic Engines

Academic engines perform deterministic computation.

## Architecture

```text
User Input
 ↓
Input Schema Validation
 ↓
Deterministic Algorithm
 ↓
Result
 ↓
Visualization Data
 ↓
AI Explanation
```

## Initial OS engines

### CPU scheduling
- FCFS
- SJF
- Priority non-preemptive
- Round Robin
- Later: preemptive variants and MLFQ where required

Outputs should include:
- execution/Gantt data
- waiting time
- turnaround time
- response time where applicable
- averages

### Memory allocation
- First Fit
- Best Fit
- Worst Fit

### Page replacement
- FIFO
- LRU
- Optimal

Outputs:
- frame states
- page faults
- hit/fault information where applicable

### Deadlock
- Banker's safety algorithm
- Banker's resource request

Outputs:
- Need matrix
- Work/Available evolution
- safe sequence
- safe/unsafe result

### Disk scheduling
- FCFS
- SSTF
- SCAN
- C-SCAN

Outputs:
- service order
- head movement
- total seek distance

## Engine requirements

Every engine must define:
- input schema
- output schema
- algorithm
- complexity
- edge cases
- test cases

LLMs do not provide authoritative numerical results.
