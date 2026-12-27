---
layout: default
title: "LeetCode 2645: 케이스 분류를 식 한 줄로 줄이기"
categories: [알고리즘]
tags: [C++, LeetCode]
permalink: /algorithm/minimum-additions-to-make-valid-string/
---

# LeetCode 2645: 케이스 분류를 식 한 줄로 줄이기

케이스가 많아 보이는 문제를 표로 써 보고, 답이 같은 것끼리 묶어 `3 - 길이`라는 식으로 줄인 과정을 정리했다.

## 문제

`a`, `b`, `c`로만 이루어진 문자열 `word`가 있다. 아무 위치에나 글자를 넣어서 `abc`가 반복되는 문자열로 만들 때, 넣어야 하는 글자의 최소 개수를 구한다. [LeetCode 2645. Minimum Additions to Make Valid String](https://leetcode.com/problems/minimum-additions-to-make-valid-string/)

| 입력 | 완성된 문자열 | 답 |
|---|---|---|
| `b` | `abc` | 2 |
| `aaa` | `abcabcabc` | 6 |
| `abc` | `abc` | 0 |

## 한 묶음에 들어갈 글자 모으기

앞에서부터 읽으면서 같은 `abc` 안에 들어갈 수 있는 글자를 `strPrev`에 모은다. `a` 뒤에는 `b`나 `c`가, `b` 뒤에는 `c`가 붙을 수 있다. `c` 뒤에는 아무것도 붙을 수 없다. 붙을 수 없는 글자가 나오면 지금 묶음을 끝내고 새 묶음을 시작한다.

예를 들어 `abacb`는 `ab` / `ac` / `b`로 나뉜다.

## 막힌 곳: 묶음마다 무엇을 추가하지?

묶음을 끝낼 때 빠진 글자를 채워야 한다. 처음에는 `a`만 있으면 `b`와 `c`를 넣고, `ac`면 `b`를 넣는 식으로 케이스를 나누려고 했다. 그런데 `strPrev`가 될 수 있는 값을 전부 써 보니 7가지뿐이었다.

| `strPrev` | 빠진 글자 | 추가할 개수 |
|---|---|---|
| `a` | `b`, `c` | 2 |
| `b` | `a`, `c` | 2 |
| `c` | `a`, `b` | 2 |
| `ab` | `c` | 1 |
| `ac` | `b` | 1 |
| `bc` | `a` | 1 |
| `abc` | 없음 | 0 |

빠진 글자는 줄마다 다르다. 하지만 문제가 묻는 것은 개수이고, **답이 같은 것끼리 묶으면** 세 가지만 남는다.

| `strPrev`의 길이 | 추가할 개수 |
|---|---|
| 1 | 2 |
| 2 | 1 |
| 3 | 0 |

두 값을 더하면 항상 3이다. 그래서 일곱 가지 케이스가 `3 - strPrev.length()` 하나로 줄어든다.

## 질문을 바꾸면 식이 먼저 보인다

표 없이도 질문을 바꾸면 같은 식에 닿는다.

- **무엇을 추가하지?** 빠진 글자를 하나씩 따져야 해서 케이스가 7개로 늘어난다.
- **완성된 모습은 뭐고, 거기서 얼마나 모자라지?** 완성된 묶음은 언제나 `abc`, 즉 3글자다. 지금 있는 글자 수를 빼면 끝난다.

이 뺄셈은 지금 있는 글자를 모두 그대로 쓸 수 있을 때만 맞다. 묶음에 `aa`나 `ba`가 들어올 수 있다면 `3 - 2 = 1`은 틀린 답이 된다. 글자를 붙이기 전에 순서를 검사해서 이런 묶음을 막았기 때문에 길이만 봐도 된다.

## 코드

```cpp
#include <string>
using namespace std;

// 같은 묶음 안에서 chCur가 strPrev 뒤에 붙을 수 있는지 확인한다.
bool isOk(const string& strPrev, char chCur) {
    return strPrev.back() < chCur;
}

class Solution {
public:
    int addMinimum(string word) {
        string strPrev = "";
        int ans = 0;

        for (int i = 0; i < word.length(); i++) {
            if (strPrev == "") {
                strPrev = word[i];
                continue;
            }

            if (isOk(strPrev, word[i])) {
                strPrev += word[i];
            } else {
                ans += 3 - strPrev.length();  // 완성된 길이 - 현재 길이
                strPrev = word[i];
            }
        }

        ans += 3 - strPrev.length();  // 마지막에 남은 묶음
        return ans;
    }
};
```

반복문은 새 묶음이 시작될 때 이전 묶음을 계산한다. 마지막 묶음 뒤에는 새 묶음이 없으므로 반복문이 끝난 다음 한 번 더 더한다. 예외처럼 보이지만 식은 같다.

글자를 한 번씩만 보므로 시간 복잡도는 O(n)이고, `strPrev`는 최대 3글자라 추가 공간은 O(1)이다.

## 같은 질문을 전체에 던지기

묶음 하나가 아니라 문자열 전체에 "완성된 모습은 뭐지?"라고 물을 수도 있다. 묶음이 `k`개면 완성된 문자열은 `3k`글자이므로 답은 `3k - word.length()`다. `aaa`는 묶음이 3개라서 `9 - 3 = 6`이다. 이렇게 보면 `strPrev` 없이 묶음 수만 세도 된다.

## 헷갈렸던 C++ 문법

- `length`는 함수라서 `strPrev.length()`처럼 괄호를 붙여 호출한다.
- `strPrev[i]`는 `char`이므로 `"a"`가 아니라 `'a'`와 비교한다. 큰따옴표로 쓰면 문자열이 되어 컴파일 오류가 난다.

## 다음에 써먹을 것

1. 케이스가 많아 보이면 전부 표로 써 보고, 답이 같은 것끼리 묶는다.
2. "무엇을 추가하지?"에서 막히면 "완성된 모습은 뭐고, 거기서 얼마나 모자라지?"로 바꿔 묻는다.
3. 줄인 식이 어떤 조건 덕분에 맞는지 확인한다. 이 문제에서는 묶음 안의 글자가 겹치지 않고 순서대로 있다는 조건이었다.
