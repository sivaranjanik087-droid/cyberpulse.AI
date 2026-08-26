# CyberPulse AI - AI Methodology

## Anomaly Detection Engine

### Approach
CyberPulse uses a statistical hybrid approach combining behavioral profiling with weighted feature scoring.

### Behavioral Baseline
For each user and device, CyberPulse maintains:
- **Login time histogram** (24-hour buckets)
- **Known locations** (set of previously observed)
- **Known devices** (set of previously seen)
- **API request rate** (rolling average min/max)
- **File access volume** (hourly average)
- **Session duration** (average)
- **Typical privilege level**

### Deviation Scoring
When a new event arrives, each dimension is checked against the baseline:

| Feature | Weight | Detection Method |
|---------|--------|-----------------|
| Login time | 0.25 | Hour-of-day probability vs histogram |
| Location | 0.20 | Set membership check |
| Device | 0.20 | Set membership check |
| API volume | 0.15 | Ratio vs baseline range |
| File access | 0.10 | Ratio vs hourly average |
| Event severity | 0.10 | Severity-to-score mapping |

### Confidence Calculation
```
confidence = min(avg_feature_weight + factor_count_boost + multi_signal_bonus, 0.99)
```

## Risk Scoring Formula

### Version: risk-formula-v1

```
risk = clamp(sum of weighted contributions, 0, 100)

Weights:
  anomaly:      30
  severity:     20
  correlation:  20
  asset:        10
  data:         10
  velocity:      6
  intel:         4

Bands:
  0-24:    LOW
  25-49:   MEDIUM
  50-74:   HIGH
  75-100:  CRITICAL
```

### Input Factors
- **Anomaly**: Peak anomaly score from correlated events
- **Severity**: Maximum severity weight across events
- **Correlation**: Confidence of the correlation engine match
- **Asset**: Criticality of the affected user/device (based on role, privileges)
- **Data**: Proportion of data-access events (mass file access, data transfer)
- **Velocity**: Events-per-minute normalized to expected baseline (12/min)
- **Intel**: Whether source IP matches threat intelligence records

## Correlation Rules

Built-in detection patterns:

1. **Brute Force**: 3+ LOGIN_FAILURE within 60s
2. **Account Compromise**: LOGIN_FAILURE → NEW_DEVICE → PRIVILEGE_CHANGE within 180s
3. **Data Exfiltration**: MASS_FILE_ACCESS → DATA_TRANSFER within 120s
4. **Privilege Escalation**: PRIVILEGE_CHANGE → ADMIN_ACTION → FILE_ACCESS within 120s
5. **Insider Risk**: NEW_DEVICE → MASS_FILE_ACCESS → DATA_TRANSFER within 300s
6. **Lateral Movement**: NEW_DEVICE → LOGIN_SUCCESS → PRIVILEGE_CHANGE → FILE_ACCESS within 300s
7. **API Abuse**: UNUSUAL_API_VOLUME → DATA_TRANSFER within 120s
8. **Suspicious Device**: NEW_DEVICE → UNUSUAL_API_VOLUME → MASS_FILE_ACCESS within 180s

## Escalation Prediction

Uses trend analysis:
- Monitors severity trend slope over recent events
- Calculates velocity contribution from risk factors
- Projects risk increase over 15-minute horizon
- Estimates escalation probability based on current risk + momentum

## Limitations

- Behavioral baselines require historical data accumulation
- Single-tenant per-deployment model (organization isolation at query level)
- Detection rules are pattern-based (no adaptive ML retraining)
- Prediction horizon is fixed at 15 minutes
- No real-time threat intelligence feed integration (demo data only)

## Future Improvements

- Isolation Forest / autoencoder anomaly models
- Adaptive baseline with automatic concept drift detection
- Natural language incident summaries via LLM integration
- Cross-organization threat intelligence sharing
- Automated playbook execution engine
- Red team / blue team simulation environments
