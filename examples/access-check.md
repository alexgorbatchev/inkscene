# Site access

```mermaid
flowchart TD
  arrive[Arrive] --> gate{Gate open?}
  gate -->|Yes| survey[Start survey]
  gate -->|No| call[Call ranger]
  class survey double-outline
```
