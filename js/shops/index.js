// Register över verksamheter. Lägg till nya här när de byggs.
import dator from './dator/index.js';
import restaurang from './restaurang/index.js';
import { $t } from '../core/i18n.js';

export const SHOPS = [
  { id: 'dator', icon: '🖥️', name: $t('Datorbutiken'), desc: $t('Bygg datorer åt kunderna'), module: dator },
  { id: 'restaurang', icon: '🍔', name: $t('Hamburgerbaren'), desc: $t('Bygg burgare åt kunderna – 1955 till i dag'), module: restaurang },
  { id: 'bilverkstad', icon: '🚗', name: $t('Bilverkstaden'), desc: $t('Skruva ihop bilar – kommer snart'), module: null },
];
