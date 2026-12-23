module.exports = (values) => ({
  SQLiteStorage: class {
    getAllKeysSync() {
      return [...values.keys()];
    }
    getItemSync(key) {
      return values.get(key);
    }
    setItemSync(key, value) {
      values.set(key, value);
    }
    removeItemSync(key) {
      return values.delete(key);
    }
    clearSync() {
      values.clear();
    }
  },
});
