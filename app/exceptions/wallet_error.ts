export default class WalletError extends Error {
  constructor(
    message: string,
    public code: string
  ) {
    super(message)
    this.name = 'WalletError'
  }
}
