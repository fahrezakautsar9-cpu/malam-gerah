"""Fail closed if the configuration diverges from this frozen research run."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
CFG = json.loads((ROOT / 'config/protocol.json').read_text(encoding='utf8'))
FROZEN_SETTINGS = {
    'version': '1.1-exploratory', 'station': 'IDU096749-1',
    'start_year': 2019, 'train_end': 2022, 'validation_years': [2023],
    'test_years': [2024, 2025], 'seed': 20261213,
    'bootstrap_repetitions': 2000, 'bootstrap_blocks': [14, 7, 28],
    'budgets': [.05, .10, .20], 'primary_quantile': .9, 'logistic_C': 1.0,
    'quality_policy': 'Accept explicit good flags 1, or 5 for documented legacy ISD sources. Reject calculated, missing and failed quality flags. Match T/Td source, source station and report type.',
}

def validate_frozen_settings(config):
    changed = [key for key, expected in FROZEN_SETTINGS.items()
               if config.get(key) != expected]
    if changed:
        raise ValueError('Unsupported protocol change: ' + ', '.join(changed)
                         + '. Revise and review the implementation before a new run.')

validate_frozen_settings(CFG)
