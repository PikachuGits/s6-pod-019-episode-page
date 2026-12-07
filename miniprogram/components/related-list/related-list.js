Component({
  properties: {
    items: { type: Array, value: [] },
  },
  methods: {
    onTap(e) {
      const slug = e.currentTarget.dataset.slug;
      this.triggerEvent('open', { slug });
    },
  },
});
