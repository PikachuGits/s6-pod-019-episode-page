interface ReferralButtonData {
  cta: string;
}

interface ReferralButtonProps {
  // 微信 PropertyOption 要求属性表带索引签名。
  [key: string]: any;
  cta: { type: StringConstructor; value: string };
}

interface ReferralButtonMethods {
  // 微信 Component 的 MethodOption 要求方法集合带索引签名。
  [key: string]: (...args: any[]) => void;
  onTap(): void;
}

Component<ReferralButtonData, ReferralButtonProps, ReferralButtonMethods>({
  properties: {
    cta: { type: String, value: '请平台引荐' },
  },

  methods: {
    onTap() {
      this.triggerEvent('referral', { cta: this.data.cta });
    },
  },
});
