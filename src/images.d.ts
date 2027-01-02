/** Metro replaces the imported image with a number, which `Image` receives in `source`. */
declare module '*.png' {
  const image: number
  export default image
}
