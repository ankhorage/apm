import { homedir } from 'node:os';
import path from 'node:path';

/*** Locate the CLI representation of the APM configuration below the user's home directory. */
export function apmConfigPath(home: string = homedir()): string {
  return path.join(home, '.ankh', 'apm.config.json');
}
