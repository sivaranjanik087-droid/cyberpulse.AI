/**
 * Risk engine configuration - documented, deterministic and configurable.
 *
 * RISK FORMULA (v1):
 *   risk = clamp( Σ weighted contributions , 0, 100 )
 *
 * Contributions:
 *   anomaly        = maxEventAnomalyScore * W_ANOMALY            (behavioral deviation strength)
 *   severity       = SEVERITY_WEIGHT[severity] * W_SEVERITY      (event severities)
 *   correlation    = ruleConfidence * W_CORRELATION              (multi-signal corroboration)
 *   asset          = assetCriticality(0..1) * W_ASSET            (privilege level / device criticality)
 *   data           = dataSensitivity(0..1) * W_DATA              (volume/sensitivity of accessed data)
 *   velocity       = min(eventsPerMinute / VELOCITY_NORM, 1) * W_VELOCITY   (attack tempo)
 *   intel          = intelHit ? W_INTEL : 0                       (threat-intel match)
 *
 * Bands: 0-24 LOW, 25-49 MEDIUM, 50-74 HIGH, 75-100 CRITICAL.
 */
export const RISK_CONFIG = {
  version: 'risk-formula-v1',
  weights: {
    anomaly: 30,
    severity: 20,
    correlation: 20,
    asset: 10,
    data: 10,
    velocity: 6,
    intel: 4,
  },
  velocityNormalizationPerMinute: 12,
  escalationHorizonMinutes: 15,
} as const;

export type RiskWeights = typeof RISK_CONFIG.weights;
