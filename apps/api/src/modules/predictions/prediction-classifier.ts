import type {
  AlertSeverity,
  DriftClassification,
  MachineStatus
} from '@physiotwin/shared';

export interface ClassificationResult {
  machineStatus: MachineStatus;
  alertSeverity: AlertSeverity | null;
  alertType: string | null;
  rootCauseKey: string | null;
  message: string | null;
}

export function classifyPredictionStatus(params: {
  predictedRul: number;
  riskScore: number;
  driftFlag: DriftClassification;
  driftedChannel: string | null;
  warningRul: number;
  criticalRul: number;
}): ClassificationResult {
  // INV-05: Single-channel SUSPECTED_SENSOR_DRIFT MUST NOT escalate to CRITICAL mechanical fault.
  if (params.driftFlag === 'SUSPECTED_SENSOR_DRIFT') {
    const channel = params.driftedChannel ?? 'unknown_channel';
    return {
      machineStatus: 'SENSOR_DRIFT',
      alertSeverity: 'WARNING',
      alertType: 'SENSOR_DRIFT',
      rootCauseKey: `sensor_drift_${channel}`,
      message: `Single-channel calibration drift detected on ${channel}; mechanical shutdown suppressed (INV-05).`
    };
  }

  if (params.predictedRul <= params.criticalRul || params.riskScore >= 0.8) {
    return {
      machineStatus: 'CRITICAL',
      alertSeverity: 'CRITICAL',
      alertType: 'MECHANICAL_DEGRADATION',
      rootCauseKey: 'rul_critical_breach',
      message: `Critical degradation detected (RUL ${params.predictedRul.toFixed(1)}, risk ${(params.riskScore * 100).toFixed(0)}%).`
    };
  }

  if (params.predictedRul <= params.warningRul || params.riskScore >= 0.5) {
    return {
      machineStatus: 'WARNING',
      alertSeverity: 'WARNING',
      alertType: 'EARLY_DEGRADATION',
      rootCauseKey: 'rul_warning_band',
      message: `Early degradation warning (RUL ${params.predictedRul.toFixed(1)}, risk ${(params.riskScore * 100).toFixed(0)}%).`
    };
  }

  return {
    machineStatus: 'HEALTHY',
    alertSeverity: null,
    alertType: null,
    rootCauseKey: null,
    message: null
  };
}
