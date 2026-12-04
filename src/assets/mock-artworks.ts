const sizes = [
  [23, 1200, 800], [24, 1200, 800],
  [36, 1200, 1200], [37, 1200, 675], [38, 800, 1200], [39, 1200, 1200],
  [40, 1200, 675], [41, 900, 1200], [42, 900, 1200], [43, 1200, 675],
  [44, 800, 1200], [45, 1200, 1200], [46, 1200, 675], [47, 800, 1200],
  [48, 895, 1200], [49, 1200, 675], [50, 800, 1200], [51, 1200, 1200],
  [52, 1200, 675], [53, 900, 1200], [54, 1200, 1200], [55, 1200, 1200],
  [56, 960, 1200], [57, 800, 1200], [58, 1200, 1200], [59, 900, 1200],
  [60, 1200, 675], [61, 1200, 720], [62, 1200, 800], [63, 1200, 900],
]

const photoUrl = (number: number) => `${import.meta.env.BASE_URL}mock/mock-${number}.webp`
const ratios = new Map(sizes.map(([number, width, height]) => [photoUrl(number), width / height]))

export function mockPhotos(...numbers: number[]) {
  return numbers.map(photoUrl)
}

export function mockPhotoRatio(source: string | undefined) {
  return source ? ratios.get(source) : undefined
}
