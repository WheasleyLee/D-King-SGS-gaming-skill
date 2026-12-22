// Compare RGB thumbnails by mean absolute error. Reject close alternatives.
export function match(rgb, samples, threshold = 17, margin = 2) {
  if (!rgb.length) return '?'
  const scores = new Map()
  for (const [template, label] of samples) {
    if (template.length !== rgb.length) continue
    let error = 0
    for (let i = 0; i < rgb.length; i++) {
      error += Math.abs(rgb[i] - template[i])
    }
    scores.set(label, Math.min(scores.get(label) ?? Infinity, error / rgb.length))
  }
  const [first, second] = [...scores].sort((a,b) => a[1] - b[1])
  if (!first || first[1] >= threshold) return '?'
  if (second && second[1] - first[1] < margin) return '?'
  return first[0]
}
