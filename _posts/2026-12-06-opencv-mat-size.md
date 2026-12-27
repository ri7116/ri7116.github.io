---
layout: default
title: "OpenCV C++에서 Mat 만들기와 재사용하기"
categories: [OpenCV]
tags: [C++, Mat]
permalink: /opencv/mat-size/
---

# OpenCV C++에서 Mat 만들기와 재사용하기

`cv::Size`로 이미지 크기를 넘기고, `cv::Mat_<T>`로 원소 타입을 지정하고, `create()`로 작업용 버퍼를 재사용하는 방법을 정리했다.

## `cv::Size`로 이미지 만들기

`cv::Size(640, 480)`은 **너비 640, 높이 480**이다. 이 크기로 만든 이미지에는 480행(`rows`)과 640열(`cols`)이 있다. 행과 열을 직접 넘기는 생성자를 쓰면 `cv::Mat(480, 640, ...)` 순서가 된다. [OpenCV `Size` 문서](https://docs.opencv.org/4.x/d6/d50/classcv_1_1Size__.html) · [OpenCV `Mat` 문서](https://docs.opencv.org/4.x/d3/d63/classcv_1_1Mat.html)

```cpp
#include <opencv2/core.hpp>

cv::Size size(640, 480);
cv::Mat image(size, CV_8UC3, cv::Scalar::all(0));
```

`CV_8UC3`는 부호 없는 8비트 값 세 개를 픽셀마다 저장한다는 뜻이다. `cv::Scalar::all(0)`이 모든 채널을 0으로 채워 검은 이미지가 된다.

## `cv::Mat_<T>`로 원소 타입 지정하기

`cv::Mat_<float>`는 선언에 원소 타입이 드러나고, 원소를 읽고 쓸 때 `values(행, 열)`로 접근할 수 있다. `<<`와 `,`를 함께 쓰면 필터 커널처럼 값이 정해진 작은 행렬을 행 단위로 채울 수 있다. 일반 `cv::Mat`으로 받으면 `at<float>(행, 열)`로 접근한다. 타입이 고정된 배열에서 `Mat_<T>`를 쓰는 이유는 주로 코드의 가독성이다. [OpenCV `Mat_<T>` 문서](https://docs.opencv.org/4.x/df/dfc/classcv_1_1Mat__.html)

```cpp
cv::Mat_<float> values = (cv::Mat_<float>(2, 3) << 1, 2, 3,
                                                 4, 5, 6);
float a = values(1, 2);  // 6.0f

cv::Mat matrix = values;
float b = matrix.at<float>(1, 2);  // 6.0f
```

실습에 사용한 OpenCV 4.14.0에서는 `<<` 방식도 실행되지만, 컴파일할 때 사용 중단 예정이라는 경고가 나온다. 새 코드에서는 중괄호로 행렬의 모양과 값을 넘기는 생성자를 쓸 수 있다. [OpenCV 초기화 예제와 권장 방식](https://github.com/opencv/opencv/blob/4.x/modules/core/include/opencv2/core/mat.hpp#L541-L559)

```cpp
cv::Mat_<float> initialized({2, 3}, {1.0f, 2.0f, 3.0f, 4.0f, 5.0f, 6.0f});
```

## `create()`로 공간을 준비하고 `setTo()`로 값 채우기

- `create()`는 요청한 크기와 타입의 `Mat`을 준비한다. 둘 다 같고 버퍼가 있으면 그 메모리를 재사용하며, 기존 값도 남는다. 새로 할당할 때는 원소 값이 초기화되지 않는다.
- `setTo()`는 준비된 행렬의 원소를 지정한 값으로 채운다. 매 프레임 0으로 시작하는 마스크라면 `create()` 다음에 호출한다. [OpenCV `Mat` 문서](https://docs.opencv.org/4.x/d3/d63/classcv_1_1Mat.html)

```cpp
void prepareMask(const cv::Mat& frame, cv::Mat& mask) {
    mask.create(frame.size(), CV_8UC1);
    mask.setTo(cv::Scalar(0));
}
```

프레임을 처리하는 루프 밖에 `cv::Mat mask;`를 두고, 루프 안에서 `prepareMask(frame, mask)`를 호출하면 프레임 크기가 같을 때 작업용 메모리를 재사용할 수 있다. 한 번만 만들고 바로 0으로 채울 때는 `cv::Mat mask(size, CV_8UC1, cv::Scalar(0));`로 충분하다.
