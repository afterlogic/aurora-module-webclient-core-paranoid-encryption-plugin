export function arrayToHexString(input: Uint8Array): string {
  return Array.from(input)
    .map((element) => {
      const hex = element.toString(16)
      return hex.length === 1 ? `0${hex}` : hex
    })
    .join('')
}

export function hexStringToArray(hex: string): number[] {
  const result: number[] = []

  if (hex.length === 0 || hex.length % 2 !== 0) {
    return result
  }

  for (let index = 0; index < hex.length; index += 2) {
    result.push(parseInt(hex.substring(index, index + 2), 16))
  }

  return result
}
