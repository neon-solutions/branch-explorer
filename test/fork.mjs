import assert from 'node:assert/strict';
import test from 'node:test';

const base = new URL('/api/', process.env.VITE_API_BASE);

async function request(path, body) {
  const response = await fetch(new URL(path, base), body && {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  assert.ok(response.ok, `${path}: ${response.status} ${result.error}`);
  return result;
}

async function panel(id) {
  const data = await request(`panel?b=${id}`);
  assert.equal(data.branch.id, id);
  assert.equal(data.database.error, null);
  assert.equal(data.storage.error, null);
  for (const table of data.database.tables) assert.equal(table.error, null);
  return {
    rows: data.database.tables.find(t => t.name === 'widgets').rows.map(row => row.id).sort(),
    files: data.storage.buckets.find(b => b.name === 'assets').objects.map(o => o.key).sort(),
    tables: data.database.tables.map(t => t.name),
  };
}

test('fork copies database and storage, then isolates writes and deletes', async t => {
  const { projectId, trunkId, branches } = await request('branches');
  assert.equal(projectId, process.env.TARGET_PROJECT_ID);
  const original = await panel(trunkId);
  assert.ok(original.files.length && original.rows.length && original.tables.includes('notes'));
  const { branchId: branch } = await request('fork', { parent: trunkId });
  assert.ok(branch && branch !== trunkId && !branches.some(b => b.id === branch));
  t.after(async () => {
    await request('kill', { branch });
    assert.ok(!(await request('branches')).branches.some(b => b.id === branch));
  });

  assert.deepEqual(await panel(branch), original);
  await request('mutate', { branch, kind: 'widget' });
  const added = (await panel(branch)).rows.filter(id => !original.rows.includes(id));
  assert.equal(added.length, 1);
  await request('row/delete', { branch, table: 'widgets', pk: 'id', value: String(added[0]) });
  for (const kind of ['file', 'image']) {
    await request('mutate', { branch, kind });
    const files = (await panel(branch)).files.filter(key => !original.files.includes(key));
    assert.equal(files.length, 1);
    const query = new URLSearchParams({ b: branch, bucket: 'assets', key: files[0] });
    const preview = await fetch(new URL(`object?${query}`, base));
    assert.equal(preview.status, 200);
    const bytes = new Uint8Array(await preview.arrayBuffer());
    assert.ok(bytes.length);
    if (kind === 'image') assert.deepEqual([...bytes.slice(0, 3)], [255, 216, 255]);
    await request('object/delete', { branch, bucket: 'assets', key: files[0] });
  }
  assert.deepEqual(await panel(branch), original);
  await request('table/drop', { branch, table: 'notes' });
  assert.ok(!(await panel(branch)).tables.includes('notes'));
  assert.deepEqual(await panel(trunkId), original);
});
