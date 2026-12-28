---
layout: default
title: "C++ map 사용법: 있는지 확인하기, 그리고 unordered_map과의 차이"
categories: [알고리즘]
tags: [C++, 자료구조]
permalink: /algorithm/cpp-map-usage/
---

# C++ map 사용법: 있는지 확인하기, 그리고 unordered_map과의 차이

두 명단에 모두 있는 이름을 찾는 문제를 풀다가 `map`에서 막혔다. 값이 없을 때는 무엇과 비교할까? 넣고 빼는 것은 O(1)일까? `map`, ordered map, `unordered_map`은 어떻게 다를까? 이 질문들을 차례로 정리했다.

## 기본 사용법

`map`은 키와 값을 짝지어 저장한다. 키는 중복되지 않는다.

```cpp
map<string, int> mp;

mp["kim"] = 5;     // 넣기 (이미 있으면 덮어쓰기)
mp["kim"] += 1;    // 값 바꾸기 → 6
mp.erase("kim");   // 빼기
mp.size();         // 들어 있는 키의 개수 → 0
```

전체를 돌 때는 키와 값을 함께 꺼낸다. (C++17)

```cpp
for (const auto& [key, value] : mp) {
    cout << key << " " << value << "\n";
}
```

## 막힌 곳: 값이 없으면 무엇과 비교하지?

처음에는 `mp[name] != null`이라고 썼다. C++에는 소문자 `null`이 없고, 포인터용인 `nullptr`도 `int`와 비교할 수 없다. 무엇보다 `mp[key]`는 **키가 없으면 그 키를 새로 만들고 값을 0으로 채운다.** 비교할 "없음"이라는 값이 따로 나오지 않는다.

그래서 값이 아니라 **키가 있는지**를 묻는다.

| 방법 | 키가 있을 때 | 키가 없을 때 |
|---|---|---|
| `mp.count(key)` | `1` | `0` |
| `mp.contains(key)` (C++20) | `true` | `false` |
| `mp.find(key)` | 그 원소를 가리키는 반복자 | `mp.end()` |
| `mp[key]` | 저장된 값 | `0`, **키가 추가됨** |

있는지만 볼 때는 `count`를 쓴다.

```cpp
if (mp.count(name)) { /* 있음 */ }
```

있으면 값까지 볼 때는 `find`를 쓴다. `first`가 키, `second`가 값이다.

```cpp
auto it = mp.find(name);
if (it != mp.end() && it->second == 1) { /* 있고, 값이 1 */ }
```

`count`는 저장된 값이 아니라 키의 개수를 돌려준다. 값이 0이어도 키가 있으면 1이다.

```cpp
map<string, int> mp;
mp["park"] = 0;

cout << mp.count("park") << "\n";  // 1
cout << mp.count("lee") << "\n";   // 0
cout << mp["lee"] << "\n";         // 0, 이때 "lee"가 추가된다
cout << mp.count("lee") << "\n";   // 1
```

## 넣고 빼는 것은 O(1)일까?

`map`은 **O(log n)**이다. 평균 O(1)인 것은 `unordered_map`이다.

`map`은 키를 정렬된 상태로 유지한다. 보통 균형 이진 탐색 트리(레드-블랙 트리)로 만들어서, 키를 찾을 때마다 트리를 위에서 아래로 내려간다. 키가 100만 개여도 약 20단계 안팎이라 느린 편은 아니다. [cppreference: std::map](https://en.cppreference.com/w/cpp/container/map)

`unordered_map`은 해시 테이블이다. 키로 해시 값을 계산해 칸을 바로 찾으므로 평균 O(1)이다. 다만 여러 키가 한 칸에 몰리면 최악의 경우 O(n)이 된다. [cppreference: std::unordered_map](https://en.cppreference.com/w/cpp/container/unordered_map)

## map, ordered map, unordered_map

이름은 셋이지만 **실제로는 둘**이다. C++ 표준에 `ordered_map`이라는 컨테이너는 없다. `map`이 이미 정렬되어 있어서, `unordered_map`과 구분하려고 `map`을 ordered map이라고 부르기도 하는 것이다.

| | `map` (= ordered map) | `unordered_map` |
|---|---|---|
| 내부 구조 | 균형 이진 탐색 트리 | 해시 테이블 |
| 넣기, 빼기, 찾기 | O(log n) | 평균 O(1), 최악 O(n) |
| 순회 순서 | 키 오름차순 | 정해져 있지 않음 |
| `lower_bound` | 있음 | 없음 |
| 헤더 | `<map>` | `<unordered_map>` |

`[]`, `count`, `find`, `erase`의 사용법은 같다. 그래서 선언만 바꿔도 대부분의 코드가 그대로 돌아간다.

고르는 기준은 순서다.

- 키를 **정렬된 순서로** 돌거나 "x 이상인 첫 키"를 찾아야 하면 `map`
- **있는지, 몇 개인지**만 빠르게 알면 되면 `unordered_map`
- 값이 필요 없고 있는지만 보면 `set` 또는 `unordered_set`

## 문제에 적용하기

이름 `n`개와 `m`개를 차례로 받아, 양쪽에 모두 있는 이름을 사전순으로 출력한다. [백준 1764. 듣보잡](https://www.acmicpc.net/problem/1764)

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;

    vector<string> ans;
    map<string, int> mp;
    string name;

    for (int i = 0; i < n; i++) {
        cin >> name;
        mp[name] += 1;
    }

    for (int i = 0; i < m; i++) {
        cin >> name;
        if (mp.count(name)) {
            ans.push_back(name);
        }
    }

    sort(ans.begin(), ans.end());

    cout << ans.size() << "\n";
    for (int i = 0; i < ans.size(); i++) {
        cout << ans[i] << "\n";
    }
}
```

첫 명단이 `ohhenrie`, `charlie`, `baesangwook`이고 둘째 명단이 `obama`, `baesangwook`, `ohhenrie`, `clinton`이면 다음과 같이 나온다.

```text
2
baesangwook
ohhenrie
```

답은 `ans`에 따로 담아 정렬하므로 `map`의 순서는 쓰지 않는다. 그래서 `unordered_map`으로 바꿔도 결과가 같다.

## 다음에 써먹을 것

1. 있는지 확인할 때는 `mp[key]`보다 `count`나 `find`를 쓴다. `[]`는 확인만 해도 키를 추가한다.
2. `map`은 O(log n)이고 정렬되어 있다. `unordered_map`은 평균 O(1)이고 순서가 없다.
3. ordered map은 `map`의 다른 이름이라고 생각한다.
