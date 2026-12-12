---
layout: default
title: "OpenCV C++에서 Mat 값 채우기, 복사하기, 모양 바꾸기"
categories: [OpenCV]
permalink: /opencv/mat-copy-and-shape/
---

# OpenCV C++에서 Mat 값 채우기, 복사하기, 모양 바꾸기

[지난 글](/opencv/mat-size/)에서 `cv::Mat`을 만들고 작업용 메모리를 재사용하는 방법을 정리했다. 이번에는 `src.copyTo(dst)`를 호출하면 두 이미지가 데이터를 공유하는지 궁금했다. 복사와 공유를 먼저 구분하고, 마스크로 픽셀을 골라 덮어쓰는 방법까지 정리했다. 예제는 `<opencv2/core.hpp>`와 `<opencv2/imgproc.hpp>`를 사용하며, OpenCV 4.14.0에서 실행해 확인했다.

## `setTo()`, `copyTo()`, `clone()`에서 값이 바뀌는 곳

| 코드 | 동작 |
| --- | --- |
| `src.setTo(cv::Scalar(7))` | `src`를 7로 채운다. |
| `src.copyTo(dst)` | `src`의 픽셀 값을 `dst`의 저장 공간에 쓴다. |
| `cv::Mat snapshot = src.clone()` | 독립적인 저장 공간에 전체를 복사하고 새 `Mat`을 반환한다. |
| `cv::Mat alias = src` | `Mat` 헤더를 복사해 같은 픽셀 메모리를 가리킨다. |

아래에서 `dst`는 빈 `Mat`으로 시작한다. `copyTo()`가 `src`에 맞는 크기와 타입으로 `dst`의 메모리를 준비한다. 이미 크기와 타입이 맞는 `dst`가 있으면 그 저장 공간을 사용한다. [OpenCV `Mat` 문서](https://docs.opencv.org/4.x/d3/d63/classcv_1_1Mat.html)

```cpp
cv::Mat src(1, 3, CV_8UC1, cv::Scalar(10));
cv::Mat dst;
src.copyTo(dst);
cv::Mat snapshot = src.clone();
cv::Mat alias = src;

dst.setTo(cv::Scalar(20));
alias.setTo(cv::Scalar(30));

// src와 alias: [30, 30, 30]
// dst:          [20, 20, 20]
// snapshot:     [10, 10, 10]
```

## 마스크와 ROI로 이미지 일부에 덮어쓰기

마스크는 **어떤 픽셀**을 쓸지 고른다. 아래에서는 원본과 크기가 같은 `CV_8UC1` 마스크를 만들고, 첫 번째와 세 번째 픽셀을 선택했다. 조건은 `mask != 0`이므로 `1`과 `255` 모두 선택을 뜻한다. [OpenCV `Mat` 문서](https://docs.opencv.org/4.x/d3/d63/classcv_1_1Mat.html)

```cpp
cv::Mat src(1, 3, CV_8UC1, cv::Scalar(10));
cv::Mat dst(1, 3, CV_8UC1, cv::Scalar(9));
cv::Mat mask = cv::Mat::zeros(src.size(), CV_8UC1);
mask.at<uchar>(0, 0) = 255;
mask.at<uchar>(0, 2) = 1;

src.copyTo(dst, mask);             // dst: [10, 9, 10]
dst.setTo(cv::Scalar(7), mask);    // dst: [7, 9, 7]

cv::Mat fresh;
src.copyTo(fresh, mask);           // fresh: [10, 0, 10]
```

마스크가 0인 가운데 픽셀은 준비된 `dst`에서는 기존 값 9를 유지한다. 마스크를 사용한 `copyTo()`가 `fresh`의 메모리를 새로 할당하면 먼저 0으로 초기화하므로 가운데에는 0이 남는다.

ROI(관심 영역)는 **어디에 붙일지** 정할 때 쓴다. 아래 코드는 가로 5, 세로 4인 `canvas`의 `(x=1, y=1)`부터 가로 3, 세로 2인 영역을 값 200으로 덮어쓴다. `roi`는 `canvas`의 해당 픽셀 메모리를 공유한다. 붙일 이미지 `patch`의 크기와 타입은 ROI와 맞춘다.

```cpp
cv::Mat canvas = cv::Mat::zeros(4, 5, CV_8UC1);
cv::Mat patch(2, 3, CV_8UC1, cv::Scalar(200));
cv::Mat roi = canvas(cv::Rect(1, 1, patch.cols, patch.rows));
patch.copyTo(roi);
```

## `Vec`과 `Scalar`에는 값이 몇 개 들어갈까?

`cv::Vec<T, N>`은 `T` 타입의 값 `N`개를 담는다. `Vec3b`는 `uchar` 3개, `Vec2f`는 `float` 2개, `Vec4i`는 `int` 4개다. `Vec`은 선언한 타입에서 칸 수가 정해진다. 일반적인 BGR 이미지에서 `image.at<cv::Vec3b>(행, 열)`로 읽은 픽셀의 `[0]`, `[1]`, `[2]`를 B, G, R로 해석한다. [OpenCV `Vec` 문서](https://docs.opencv.org/4.x/d6/dcf/classcv_1_1Vec.html)

```cpp
cv::Vec3b pixel(10, 20, 30);     // uchar 3개: [10, 20, 30]
cv::Vec2f offset(1.5f, 2.0f);   // float 2개: [1.5, 2.0]

cv::Scalar a(10);               // [10,  0,  0,  0]
cv::Scalar b(10, 20);           // [10, 20,  0,  0]
cv::Scalar c(10, 20, 30);       // [10, 20, 30,  0]
cv::Scalar d(10, 20, 30, 40);   // [10, 20, 30, 40]
```

`cv::Scalar`는 `double` 네 칸을 가진 `cv::Scalar_<double>`이다. 인자 개수에 따라 앞에서부터 값을 넣고 남은 칸은 0으로 채운다. OpenCV가 채널별 상수를 받는 데 쓰는 타입이라 채널 네 개까지 표현할 수 있다. 3채널 BGR 이미지에서 `setTo(c)`를 호출하면 처음 세 칸을 사용한다. 네 번째 칸의 용도는 함수와 이미지 타입에 따라 정해진다. 네 칸을 전부 255로 채우려면 `cv::Scalar::all(255)`를 쓴다. [OpenCV `Scalar_` 문서](https://docs.opencv.org/4.x/d1/da0/classcv_1_1Scalar__.html)

## `InputArray`와 `OutputArray`로 함수 인자 읽기

함수 선언에 나오는 `InputArray`와 `OutputArray`는 `Mat` 같은 객체를 받아 입력과 출력의 역할을 나타내는 공통 인자 타입이다. 함수에 따라 `Matx`나 `std::vector`도 넘길 수 있다. 아래에서 `cvtColor()`는 입력 `image`를 읽고 출력 `gray`에 결과를 쓴다. `rectangle()`의 `InputOutputArray` 자리에는 그리기 대상인 `image`를 넘긴다. [OpenCV `InputArray` 문서](https://docs.opencv.org/4.x/d4/d32/classcv_1_1__InputArray.html) · [OpenCV `OutputArray` 문서](https://docs.opencv.org/4.x/d2/d9e/classcv_1_1__OutputArray.html) · [OpenCV 그리기 함수 문서](https://docs.opencv.org/4.x/d6/d6e/group__imgproc__draw.html)

```cpp
cv::Mat image(4, 5, CV_8UC3, cv::Scalar::all(0));
cv::Mat gray;
cv::cvtColor(image, gray, cv::COLOR_BGR2GRAY);
cv::rectangle(image, cv::Rect(1, 1, 3, 2), cv::Scalar(0, 255, 0));
```

## `reshape()`와 `resize()`는 무엇을 바꿀까?

`Mat::reshape()`는 같은 데이터에 다른 행·열·채널 구조를 붙인다. 행 수를 바꾸는 아래 예제에는 연속 메모리인 이미지를 사용했다. 반면 `cv::resize()`는 지정한 해상도에 맞춰 픽셀을 다시 샘플링한다. `cv::Size`에 넘기는 순서는 너비, 높이다. [OpenCV `Mat` 문서](https://docs.opencv.org/4.x/d3/d63/classcv_1_1Mat.html) · [OpenCV `resize()` 문서](https://docs.opencv.org/4.x/da/d54/group__imgproc__transform.html)

```cpp
cv::Mat image(480, 640, CV_8UC3, cv::Scalar::all(0));
cv::Mat rows = image.reshape(3, 240);  // 240행 × 1280열 × 3채널

cv::Mat smaller;
cv::resize(image, smaller, cv::Size(320, 240), 0, 0, cv::INTER_AREA);
// smaller: 240행 × 320열 × 3채널
```

두 결과의 행 수는 240으로 같지만, `rows`는 원본 픽셀 307,200개를 그대로 가리키고 `smaller`는 축소한 픽셀 76,800개를 담는다.
