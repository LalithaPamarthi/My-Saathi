export function createTransactionStore({ getState, persist }) {
  async function saveRecord(details) {
    const state = getState();
    const timestamp = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      timestamp,
      reference: `DEMO-${details.type.toUpperCase()}-${Date.now().toString().slice(-6)}`,
      ...details
    };
    state.records.push(record);
    await persist();
    return record;
  }

  return { saveRecord };
}
