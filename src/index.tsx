import './sheet.css';
import { defineSheetModule } from '@fumblevtt/sdk';

import { DeltaGreenChatRoll } from './ChatRoll';
import { importRoll20 } from './import/roll20';
import { createData, getName, parse } from './schema';
import { DeltaGreenSheet } from './sheet/Sheet';

export default defineSheetModule({
  parse,
  createData,
  getName,
  Sheet: DeltaGreenSheet,
  ChatRoll: DeltaGreenChatRoll,
  importCharacter: importRoll20,
});
