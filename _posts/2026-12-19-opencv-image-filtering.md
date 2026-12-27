---
layout: default
title: "OpenCV C++에서 이미지 필터링, 블러링, 샤프닝, 잡음 제거"
categories: [OpenCV]
tags: [C++, 영상 처리]
permalink: /opencv/image-filtering/
---

# OpenCV C++에서 이미지 필터링, 블러링, 샤프닝, 잡음 제거

`cv::filter2D()`를 쓰다가 `Point(-1, -1)`이 왜 커널의 가운데를 가리키는지, 필터 결과에 왜 `128`을 더하는지 궁금했다. 같은 밝기 경계에 블러링과 샤프닝을 적용해 두 효과를 비교하고, 잡음의 형태에 따라 어떤 필터를 쓸지도 정리했다.

## 1. 필터링 · `filter2D()`에서 기준점과 더할 값

커널은 현재 픽셀과 주변 픽셀에 곱할 계수를 담은 작은 행렬이다. `filter2D()`는 커널의 기준점을 현재 픽셀에 맞추고, 각 위치의 픽셀값과 계수를 곱해서 모두 더한다. 이때 커널을 뒤집지 않고 놓는 연산을 **상관 연산**이라고 한다. [OpenCV `filter2D()` 문서](https://docs.opencv.org/4.x/d4/d86/group__imgproc__filter.html)

```cpp
cv::Mat_<float> edgeKernel({1, 3}, {-1.0f, 0.0f, 1.0f});
cv::Mat edgeView;
cv::filter2D(src, edgeView, -1, edgeKernel, cv::Point(-1, -1), 128);
```

- `ddepth = -1`은 출력 이미지의 깊이를 입력과 같게 둔다. 이 글의 예제는 `src`가 8비트 회색조 이미지인 경우를 기준으로 한다.
- `Point(-1, -1)`은 **커널 크기로 가운데를 정하라는 기본값**이다. 실제 커널 좌표는 왼쪽 위부터 `(0, 0)`으로 센다. 1행 3열 커널의 가운데는 `(1, 0)`, 3×3 커널의 가운데는 `(1, 1)`이다.
- `delta = 128`은 **계산을 끝낸 값에 128을 더하고 저장한다**는 뜻이다. 위 커널은 오른쪽 픽셀값에서 왼쪽 픽셀값을 뺀다. 결과가 `-40, 0, +40`이면 각각 `88, 128, 168`로 표시된다. 결과가 0일 때의 색을 중간 회색으로 두면 밝기가 바뀌는 방향을 어두운 쪽과 밝은 쪽으로 구분할 수 있다.

8비트 결과는 `0~255` 범위를 벗어나면 잘린다. `delta = 0`으로 8비트에 저장하면 음수 결과는 모두 0이 된다. 실제 부호와 값을 후속 계산에 쓰려면 출력 깊이를 `CV_32F`로 정하고 `delta`를 0으로 둔다. [OpenCV 필터 출력 깊이와 `delta`](https://docs.opencv.org/4.x/d4/d86/group__imgproc__filter.html)

## 2. 블러링 · 주변 픽셀의 평균으로 경계 부드럽게 만들기

3×3 평균 필터는 가운데를 포함한 픽셀 9개를 모두 더해 9로 나눈다. 어두운 영역과 밝은 영역이 맞닿아 있으면 경계 근처에서 양쪽 픽셀값이 섞여 밝기가 완만하게 바뀐다. `cv::blur()`로 같은 평균 필터를 적용할 수 있다. `cv::GaussianBlur()`는 가운데에 가까운 픽셀에 더 큰 가중치를 준다. [OpenCV 블러링 예제](https://docs.opencv.org/4.x/d4/d13/tutorial_py_filtering.html)

```cpp
cv::Mat blurKernel = cv::Mat::ones(3, 3, CV_32F) / 9.0f;
cv::Mat blurred;
cv::filter2D(src, blurred, -1, blurKernel);
```

세로 방향으로 값이 일정한 직선 경계를 만들었다. 경계 양옆의 픽셀값이 원본에서 `96, 160`일 때, 평균 필터를 통과하면 `117, 139`가 된다. 두 픽셀의 밝기 차이가 `64`에서 `22`로 줄어든다.

## 3. 샤프닝 · 경계 양쪽의 밝기 차이 키우기

아래 커널은 **가운데 픽셀 × 5 − 상하좌우 픽셀의 합**을 계산한다. 가운데 값이 상하좌우의 평균보다 높으면 더 밝아지고, 낮으면 더 어두워진다. 위와 같은 경계에 적용하면 `96, 160`이 `32, 224`로 바뀌고 밝기 차이는 `192`가 된다. 주변에 잡음이 있으면 그 작은 밝기 차이도 함께 커질 수 있다. [OpenCV 샤프닝 예제](https://docs.opencv.org/4.x/d7/d37/tutorial_mat_mask_operations.html)

```cpp
cv::Mat_<float> sharpKernel({3, 3}, {
     0.0f, -1.0f,  0.0f,
    -1.0f,  5.0f, -1.0f,
     0.0f, -1.0f,  0.0f
});
cv::Mat sharpened;
cv::filter2D(src, sharpened, -1, sharpKernel);
```

평균 커널과 샤프닝 커널은 모두 계수의 합이 `1`이다. 모든 값이 같은 영역에서는 그 밝기를 유지한다. 두 호출에서 생략한 `delta`의 기본값은 0이다.

`putText()`로 이미지에 글자를 그려 필터 실습에도 쓸 수 있다. 필터를 **적용하기 전**에 글자를 그리면 글자 윤곽이 어떻게 달라지는지 볼 수 있다. **적용한 뒤**에 그리면 아래처럼 결과에 이름을 붙일 수 있다. 여기서 `Point(20, 40)`은 이미지 왼쪽 위를 원점으로 한 글자 기준선의 시작 위치다. [OpenCV `putText()` 문서](https://docs.opencv.org/4.x/d6/d6e/group__imgproc__draw.html)

```cpp
cv::putText(sharpened, "Sharpened", cv::Point(20, 40),
            cv::FONT_HERSHEY_SIMPLEX, 1.0, cv::Scalar(255), 2, cv::LINE_AA);
```

## 4. 잡음 제거 필터링 · 잡음의 모양 보고 고르기

작은 밝기 변화가 이미지 넓은 영역에 퍼져 있으면 가우시안 필터로 완화해 볼 수 있다. 검거나 흰 점이 드문드문 튀는 **소금·후추 잡음**에는 중앙값 필터가 잘 맞는다. 경계를 보존하면서 주변을 부드럽게 하려면 거리와 픽셀값 차이를 함께 고려하는 양방향 필터를 써 볼 수 있다. [OpenCV 가우시안·중앙값·양방향 필터 예제](https://docs.opencv.org/4.x/d4/d13/tutorial_py_filtering.html)

```cpp
cv::Mat gaussian, median, bilateral;
cv::GaussianBlur(src, gaussian, cv::Size(3, 3), 0);
cv::medianBlur(src, median, 3);
cv::bilateralFilter(src, bilateral, 5, 30.0, 30.0);
```

회색값 `100`으로 채운 3×3 영역에서 가운데 한 칸만 `255`로 바꿔 비교했다. 평균 필터로 계산한 가운데는 `117`이다. 중앙값 필터는 아홉 값을 정렬한 뒤 가운데 값을 고르므로 `100`이 나온다. 튀는 점이 평균에 영향을 주는 경우에도 중앙값은 주변의 대표값을 유지할 수 있다.

경계 픽셀값과 잡음 예제의 수치는 OpenCV 4.14.0에서 확인했다.
