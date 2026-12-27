---
layout: default
title: "OpenCV C++에서 어파인 변환으로 이동, 전단, 크기, 회전하기"
categories: [OpenCV]
tags: [C++, 영상 처리]
permalink: /opencv/affine-transform/
---

# OpenCV C++에서 어파인 변환으로 이동, 전단, 크기, 회전하기

`cv::warpAffine(src, dst, M, cv::Size())`를 쓰다가 두 가지가 궁금했다. 빈 `cv::Size()`를 넘기면 출력 크기는 어떻게 정해질까? `warpAffine`이라는 이름은 무슨 뜻일까? 이 두 질문을 먼저 풀고, 행렬 `M`의 값을 바꿔 이동, 전단, 크기, 회전 변환을 만드는 방법을 정리했다.

## 1. `warpAffine`의 뜻과 행렬 `M`

**warp**는 '휘게 하다, 변형하다'라는 뜻이다. '감싸다'를 뜻하는 **wrap**과 철자가 비슷해서 헷갈렸다. `warpAffine()`은 픽셀의 위치를 **어파인 변환**으로 옮겨 이미지의 모양을 바꾼다.

어파인 변환은 이동, 전단, 크기, 회전과 이들의 조합이다. 변환한 뒤에도 직선은 직선으로, 평행한 선은 평행하게 남는다. 그래서 직사각형을 변환하면 평행사변형이 된다. 변환 내용은 2×3 행렬 `M`에 담는다. [OpenCV 기하 변환 문서](https://docs.opencv.org/4.x/da/d54/group__imgproc__transform.html)

```text
M = [ a  b  c ]      x' = a·x + b·y + c
    [ d  e  f ]      y' = d·x + e·y + f
```

`c`와 `f`는 이동량이고, 나머지 네 값이 전단, 크기, 회전을 정한다. 이미지 좌표는 왼쪽 위가 `(0, 0)`이며 x는 오른쪽, y는 아래쪽으로 갈수록 커진다.

| 변환 | M의 첫 행 | M의 둘째 행 |
|---|---|---|
| 이동 | `1, 0, a` | `0, 1, b` |
| 전단 (x 방향) | `1, m, 0` | `0, 1, 0` |
| 크기 | `sx, 0, 0` | `0, sy, 0` |
| 회전 (원점 기준, 반시계 방향) | `cosθ, sinθ, 0` | `-sinθ, cosθ, 0` |

`M`은 `float`나 `double` 행렬이어야 한다. `cv::Mat_<int>`로 만들어 넘기면 실행 중에 예외가 발생한다.

## 2. 빈 `cv::Size()`는 입력과 같은 크기

`cv::Size()`는 너비와 높이가 모두 0인 객체를 만든다. `warpAffine()`의 네 번째 인자인 출력 크기에 이 값을 넘기면 **입력 이미지와 같은 크기**로 출력한다. `src.size()`를 넘긴 결과와 같다.

변환 결과에 맞춰 출력 크기가 늘어나지는 않는다. 바깥으로 나간 픽셀은 잘리므로, 전부 보이게 하려면 크기를 직접 계산해서 넘긴다.

## 3. 이동 변환

x 방향으로 150, y 방향으로 100만큼 옮긴다.

```cpp
cv::Mat_<double> move({2, 3}, {1.0, 0.0, 150.0,
                               0.0, 1.0, 100.0});
cv::Mat cropped, whole;
cv::warpAffine(src, cropped, move, cv::Size());
cv::warpAffine(src, whole, move, cv::Size(src.cols + 150, src.rows + 100));
```

너비 300, 높이 200인 흰 이미지로 비교했다. `cropped`에는 원본 픽셀 60,000개 중 15,000개만 남았다. 출력 크기를 450×300으로 늘린 `whole`에는 60,000개가 모두 남았다.

## 4. 전단 변환

전단은 이미지를 한쪽으로 밀어 기울인다. x 방향 전단에서는 각 행이 `m × y`만큼 오른쪽으로 밀린다. 아래쪽 행일수록 더 많이 움직인다.

```cpp
double m = 0.5;
cv::Mat_<double> shear({2, 3}, {1.0, m,   0.0,
                                0.0, 1.0, 0.0});
cv::Mat sheared;
cv::warpAffine(src, sheared, shear,
               cv::Size(cvRound(src.cols + src.rows * m), src.rows));
```

같은 흰 이미지에 적용하면 0행은 x = 0에서, 100행은 x = 50에서 시작한다. 가장 많이 밀리는 만큼 출력 너비를 늘려 300에서 400으로 잡았다.

## 5. 크기 변환

크기만 바꿀 때는 행렬을 만들지 않고 `cv::resize()`를 쓰면 된다. 여기서는 `cv::Size()`의 의미가 달라진다. `resize()`에 빈 크기를 넘기면 뒤에 오는 가로, 세로 배율로 출력 크기를 계산한다.

```cpp
cv::Mat half;
cv::resize(src, half, cv::Size(), 0.5, 0.5, cv::INTER_AREA);  // 300×200 → 150×100
```

`warpAffine()`으로 확대할 때는 출력 크기도 함께 키워야 한다.

```cpp
cv::Mat_<double> scale({2, 3}, {2.0, 0.0, 0.0,
                                0.0, 2.0, 0.0});
cv::Mat doubled;
cv::warpAffine(src, doubled, scale, cv::Size(src.cols * 2, src.rows * 2));
```

## 6. 회전 변환

표에 적은 회전 행렬은 왼쪽 위 `(0, 0)`을 중심으로 돈다. 이미지 가운데를 중심으로 돌리려면 `cv::getRotationMatrix2D()`로 행렬을 만든다. 인자는 중심 좌표, 각도, 배율 순서다.

```cpp
cv::Point2f center(src.cols / 2.0f, src.rows / 2.0f);
cv::Mat rotation = cv::getRotationMatrix2D(center, 20, 1.0);
cv::Mat rotated;
cv::warpAffine(src, rotated, rotation, cv::Size());
```

각도의 단위는 도(degree)이고, **양수면 반시계 방향**이다. 300×200 이미지에서 가운데의 오른쪽인 `(200, 100)`에 점을 찍고 90도 회전하면 가운데의 위쪽인 `(150, 50)`으로 옮겨진다. 출력 크기를 그대로 두면 회전한 이미지의 모서리가 잘릴 수 있다.

## 7. 변환을 조합할 때는 순서 확인하기

같은 변환도 적용하는 순서에 따라 결과가 달라진다. 점 `(10, 10)`을 x 방향으로 50만큼 옮기는 변환과 2배로 확대하는 변환을 조합했다.

- 이동한 뒤 확대: `(10, 10)` → `(60, 10)` → `(120, 20)`
- 확대한 뒤 이동: `(10, 10)` → `(20, 20)` → `(70, 20)`

먼저 이동하면 이동량 50도 함께 2배가 된다.

예제의 수치는 OpenCV 4.14.0에서 확인했다.
