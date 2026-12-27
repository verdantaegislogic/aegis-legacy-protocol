export class AegisSpamShield {
  private readonly size: number
  private readonly bitArray: Uint8Array

  constructor(size = 10007) {
    this.size = size
    this.bitArray = new Uint8Array(this.size)
  }

  private hash1(value: string): number {
    let hash = 0
    for (let i = 0; i < value.length; i++) {
      hash = (hash << 5) - hash + value.charCodeAt(i)
      hash |= 0
    }
    return Math.abs(hash) % this.size
  }

  private hash2(value: string): number {
    let hash = 5381
    for (let i = 0; i < value.length; i++) {
      hash = (hash << 5) + hash + value.charCodeAt(i)
      hash |= 0
    }
    return Math.abs(hash) % this.size
  }

  private normalize(phoneNumber: string): string {
    const digits = phoneNumber.replace(/\D/g, "")
    return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits
  }

  addSpamNumber(phoneNumber: string): void {
    const clean = this.normalize(phoneNumber)
    if (!clean) return
    this.bitArray[this.hash1(clean)] = 1
    this.bitArray[this.hash2(clean)] = 1
  }

  isSpam(phoneNumber: string): boolean {
    const clean = this.normalize(phoneNumber)
    if (!clean) return false
    return this.bitArray[this.hash1(clean)] === 1 && this.bitArray[this.hash2(clean)] === 1
  }
}

let sharedShield: AegisSpamShield | null = null

export function getSpamShield(): AegisSpamShield {
  if (!sharedShield) {
    sharedShield = new AegisSpamShield()
    sharedShield.addSpamNumber("+12093324588")
  }
  return sharedShield
}
