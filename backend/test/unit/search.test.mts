import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchText, searchWords, serviceKey } from '../../dist/common/search.js';

test('Azərbaycan hərfləri və digraflar normallaşdırılır', () => {
  assert.deepEqual(searchWords('Şalvar qısaltma'), ['salvar', 'qisaltma']);
  assert.deepEqual(searchWords('shalvar qisaltma'), ['salvar', 'qisaltma']);
  assert.deepEqual(searchWords('Səyyar Qutabçı'), ['seyyar', 'qutabci']);
  assert.deepEqual(searchWords('chay khana'), ['cay', 'xana']);
});

test('axtarış mətni və xidmət açarı', () => {
  assert.equal(searchText('Toyuq dönər', null, 'Beşiktaş'), 'toyuq doner besiktas');
  assert.equal(serviceKey('Toyuq  DÖNƏR'), serviceKey('toyuq doner'));
});
