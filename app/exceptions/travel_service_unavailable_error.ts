export default class TravelServiceUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TravelServiceUnavailableError'
  }
}
