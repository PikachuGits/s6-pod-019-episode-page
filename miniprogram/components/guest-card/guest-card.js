Component({
  properties: {
    guest: { type: Object, value: {} },
  },
  methods: {
    onTap() {
      // 嘉宾主页不在本单范围，这里只抛出事件供上层接入。
      this.triggerEvent('open', { guest: this.data.guest });
    },
  },
});
