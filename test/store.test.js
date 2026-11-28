import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../lib/store.js';
test('privacy, mutuality, retries, persistence and exhaustion', () => {
  const dir = mkdtempSync(join(tmpdir(),'coy-'));
  const file = join(dir,'db');
  let s = createStore(file);
  try {
    assert.equal(s.feed().length, 30);
    assert.deepEqual(s.matches(), []);
    for (const p of s.feed()) assert.deepEqual(Object.keys(p).sort(), ['age','bio','city','id','interests','name','photo']);
    assert.deepEqual(s.swipe(2,'like'), {createdMatch:false});
    assert.deepEqual(s.swipe(4,'pass'), {createdMatch:false});
    assert.deepEqual(s.swipe(1,'like'), {createdMatch:true});
    assert.deepEqual(s.swipe(1,'like'), {createdMatch:false});
    assert.equal(s.swipe(1,'pass').status,409);
    assert.equal(s.swipe(3,'bad').status,400);
    assert.equal(s.swipe(99,'like').status,404);
    s.close(); s = createStore(file);
    assert.deepEqual(s.matches().map(p=>p.id), [1]);
    assert.equal(s.feed().length,27);
    for (const p of s.feed()) s.swipe(p.id,'pass');
    assert.deepEqual(s.feed(),[]);
  } finally { s.close(); rmSync(dir,{recursive:true}); }
});
