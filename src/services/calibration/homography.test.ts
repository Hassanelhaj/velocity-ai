import { expect, test } from 'vitest';
import { homography, project, type Point } from './homography';

const image: Point[] = [[0.4, 0.3], [0.6, 0.3], [0.9, 0.9], [0.1, 0.9]];
const road: Point[] = [[0, 20], [3.5, 20], [3.5, 0], [0, 0]];

test('maps reference points and respects perspective', () => {
  const h = homography(image, road)!;
  image.forEach((p, i) => project(h, p)!.forEach((v, j) => expect(v).toBeCloseTo(road[i][j], 6)));
  // Diagonals of the image quad meet at the true centre of the rectangle.
  const [x, y] = project(h, [0.5, 0.42])!;
  expect(x).toBeCloseTo(1.75, 6);
  expect(y).toBeCloseTo(10, 6);
});

test('rejects collinear and crossed points', () => {
  expect(homography([[0, 0], [1, 1], [2, 2], [0, 1]], road)).toBeNull();
  expect(homography([image[0], image[2], image[1], image[3]], road)).toBeNull();
});
