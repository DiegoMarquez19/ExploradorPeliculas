/** Error con código HTTP. Los controladores lo lanzan y el errorHandler lo convierte en JSON. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
