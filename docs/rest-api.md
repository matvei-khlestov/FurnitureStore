# Спецификация REST API FurnitureStore

## 1. Общие положения

REST API предназначен для взаимодействия клиентской
и серверной частей веб-приложения FurnitureStore.

Серверная часть реализуется на Java 21
с использованием Spring Boot и Spring Web.

Для обмена данными используются HTTP/HTTPS
и формат JSON.

Базовый адрес API в среде разработки:

```text
http://localhost:8080/api
```

Основные HTTP-заголовки:

```http
Content-Type: application/json
Accept: application/json
Authorization: Bearer <accessToken>
```

Для загрузки файлов используется multipart/form-data.

## 2. Соглашения

- Названия ресурсов указываются на английском языке.
- Названия ресурсов используются во множественном числе.
- URL формируются в нижнем регистре.
- Для составных названий используются дефисы.
- Поля JSON именуются в формате camelCase.
- Поля базы данных именуются в формате snake_case.
- Даты передаются в формате ISO 8601.
- Денежные значения передаются в рублях.
- Идентификаторы соответствуют типу bigint в PostgreSQL.
- Идентификаторы в JSON передаются строками для исключения
  потери точности JavaScript.
- Пароли и хеши паролей не возвращаются клиенту.
- Для передачи данных используются DTO.
- Структура DTO не обязана полностью повторять структуру таблиц.
- Идентификатор авторизованного пользователя определяется
  на сервере на основании токена авторизации.

## 3. HTTP-методы

| Метод | Назначение |
|---|---|
| GET | Получение данных |
| POST | Создание ресурса или выполнение операции |
| PUT | Полное обновление ресурса |
| PATCH | Частичное обновление ресурса |
| DELETE | Удаление ресурса |

## 4. Уровни доступа

| Уровень | Назначение |
|---|---|
| PUBLIC | Доступ без авторизации |
| USER | Доступ авторизованного покупателя |
| ADMIN | Доступ администратора |
| AUTHENTICATED | Доступ авторизованного пользователя |

PUBLIC является уровнем доступа, а не ролью в базе данных.

В базе данных предусмотрены роли USER и ADMIN.

## 5. Аутентификация и авторизация

### 5.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| POST | /auth/register | Регистрация | PUBLIC |
| POST | /auth/login | Авторизация | PUBLIC |
| POST | /auth/logout | Выход из учётной записи | AUTHENTICATED |
| POST | /auth/forgot-password | Запрос восстановления пароля | PUBLIC |
| POST | /auth/reset-password | Установка нового пароля | PUBLIC |

### 5.2. Регистрация

POST /auth/register

Тело запроса:

```json
{
  "firstName": "Иван",
  "lastName": "Иванов",
  "email": "ivan@example.com",
  "phone": "+79990000000",
  "password": "ExamplePassword123",
  "confirmPassword": "ExamplePassword123",
  "acceptTerms": true
}
```

Успешный ответ: 201 Created.

```json
{
  "id": "1",
  "firstName": "Иван",
  "lastName": "Иванов",
  "email": "ivan@example.com",
  "phone": "+79990000000",
  "role": "USER",
  "isActive": true
}
```

Правила регистрации:

- Имя и фамилия обязательны.
- Электронная почта должна быть уникальной.
- Электронная почта должна иметь корректный формат.
- Номер телефона является необязательным.
- Пароль должен содержать не менее 8 символов.
- Пароли должны совпадать.
- Пользователь должен принять условия использования.
- Роль USER устанавливается сервером.
- Пароль сохраняется на сервере в хешированном виде.

Поля confirmPassword и acceptTerms используются
для проверки запроса и не сохраняются в таблице users.

### 5.3. Авторизация

POST /auth/login

Тело запроса:

```json
{
  "email": "ivan@example.com",
  "password": "ExamplePassword123"
}
```

Успешный ответ: 200 OK.

```json
{
  "accessToken": "example-access-token",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": "1",
    "firstName": "Иван",
    "lastName": "Иванов",
    "email": "ivan@example.com",
    "phone": "+79990000000",
    "role": "USER",
    "isActive": true
  }
}
```

Неактивные пользователи не могут авторизоваться.

### 5.4. Восстановление пароля

POST /auth/forgot-password

Тело запроса:

```json
{
  "email": "ivan@example.com"
}
```

Успешный ответ: 200 OK.

```json
{
  "message": "Если учётная запись существует, инструкция по восстановлению пароля будет отправлена на электронную почту."
}
```

POST /auth/reset-password

Тело запроса:

```json
{
  "token": "example-reset-token",
  "password": "NewPassword123",
  "confirmPassword": "NewPassword123"
}
```

Успешный ответ: 200 OK.

```json
{
  "message": "Пароль успешно изменён."
}
```

Токен восстановления должен иметь ограниченный срок
действия и использоваться только один раз.

Механизм хранения токенов восстановления определяется
на этапе реализации серверной части.

### 5.5. Выход из учётной записи

POST /auth/logout

Успешный ответ: 204 No Content.

Клиентская часть удаляет данные текущей сессии.

Механизм досрочного отзыва JWT определяется
на этапе реализации серверной части.

## 6. Профиль пользователя

### 6.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /users/me | Получение профиля | AUTHENTICATED |
| PATCH | /users/me | Редактирование профиля | AUTHENTICATED |
| PATCH | /users/me/password | Изменение пароля | AUTHENTICATED |

### 6.2. Получение профиля

GET /users/me

```json
{
  "id": "1",
  "firstName": "Иван",
  "lastName": "Иванов",
  "email": "ivan@example.com",
  "phone": "+79990000000",
  "role": "USER",
  "isActive": true,
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T10:00:00Z"
}
```

### 6.3. Редактирование профиля

PATCH /users/me

```json
{
  "firstName": "Иван",
  "lastName": "Иванов",
  "email": "ivan.new@example.com",
  "phone": "+79991111111"
}
```

Успешный ответ: 200 OK.

Возвращается обновлённый профиль пользователя.

Пользователь не может самостоятельно изменять
свою роль и состояние isActive.

Почта нормализуется удалением внешних пробелов и приведением к нижнему
регистру. При совпадении с адресом другой учётной записи независимо
от роли и активности возвращается HTTP 409 EMAIL_ALREADY_EXISTS.
В Mock API фактически изменённый адрес сразу заменяет прежний для входа
без отправки письма. Для Spring Boot потребуются повторная проверка
личности и подтверждение нового адреса.

Перед PATCH клиент запрашивает GET /users/me и сверяет updatedAt с
исходной версией формы. При конфликте PATCH не отправляется. Проверка
не гарантирует атомарность REST-операции, поскольку между GET и PATCH
возможна другая запись. Mock API повторяет проверку под блокировкой.
В тело PATCH и заголовки версия не добавляется.

### 6.4. Изменение пароля

PATCH /users/me/password

```json
{
  "currentPassword": "ExamplePassword123",
  "newPassword": "NewPassword123",
  "confirmPassword": "NewPassword123"
}
```

Успешный ответ: 204 No Content.

Проверяются текущий пароль, минимум 8 символов нового пароля и
совпадение с подтверждением. Пароли сравниваются без преобразований.
HTTP 400 VALIDATION_ERROR содержит ошибку в fieldErrors у currentPassword
«Неверный текущий пароль» или у newPassword «Новый пароль должен
отличаться от текущего» при совпадении с текущим.

При фактической смене почты или пароля Mock API в одной операции
обновляет данные и аннулирует остальные сессии и все токены
восстановления владельца. Текущая сессия сохраняет исходный срок
действия. Неуспешная операция не меняет данные и сессии.
Spring Boot должен обеспечить отзыв остальных JWT и токенов
восстановления на сервере с сохранением текущей сессии.

## 7. Категории мебели

### 7.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /categories | Получение категорий | PUBLIC |
| GET | /categories/{categoryId} | Получение категории | PUBLIC |

### 7.2. Получение категорий

GET /categories

```json
[
  {
    "id": "1",
    "name": "Диваны",
    "description": "Диваны на заказ",
    "imageUrl": "/images/categories/sofas.jpg",
    "isActive": true
  },
  {
    "id": "2",
    "name": "Кровати",
    "description": "Кровати на заказ",
    "imageUrl": "/images/categories/beds.jpg",
    "isActive": true
  }
]
```

В общедоступном каталоге отображаются
только активные категории.

## 8. Материалы и цвета

### 8.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /materials | Получение материалов | PUBLIC |
| GET | /colors | Получение цветов | PUBLIC |

### 8.2. Получение материалов

GET /materials

```json
[
  {
    "id": "1",
    "name": "Велюр",
    "description": "Мягкая мебельная ткань",
    "isActive": true
  },
  {
    "id": "2",
    "name": "Рогожка",
    "description": "Плотная мебельная ткань",
    "isActive": true
  }
]
```

### 8.3. Получение цветов

GET /colors

```json
[
  {
    "id": "1",
    "name": "Серый",
    "hexCode": "#808080",
    "isActive": true
  },
  {
    "id": "2",
    "name": "Бежевый",
    "hexCode": "#D6C6B8",
    "isActive": true
  }
]
```

Общедоступные эндпоинты возвращают
только активные материалы и цвета.

## 9. Каталог изделий

### 9.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /products | Получение каталога | PUBLIC |
| GET | /products/{productId} | Получение карточки изделия | PUBLIC |
| GET | /products/{productId}/materials | Доступные материалы | PUBLIC |
| GET | /products/{productId}/colors | Доступные цвета | PUBLIC |
| GET | /products/{productId}/parameters | Параметры изделия | PUBLIC |
| GET | /products/{productId}/images | Изображения изделия | PUBLIC |
| POST | /products/{productId}/calculate-price | Расчёт стоимости | PUBLIC |

### 9.2. Получение каталога

GET /products

Поддерживаемые параметры запроса:

| Параметр | Тип | Назначение |
|---|---|---|
| categoryId | string | Фильтрация по категории |
| materialId | string | Фильтрация по материалу |
| colorId | string | Фильтрация по цвету |
| search | string | Поиск по наименованию |
| page | integer | Номер страницы, начиная с 0 |
| size | integer | Количество элементов |

Пример запроса:

```http
GET /api/products?categoryId=1&materialId=2&page=0&size=12
```

Пример ответа:

```json
{
  "content": [
    {
      "id": "1",
      "categoryId": "1",
      "name": "Диван Comfort",
      "basePrice": 45000.00,
      "mainImageUrl": "/images/products/comfort.jpg",
      "averageRating": 4.8,
      "reviewCount": 12,
      "isActive": true
    }
  ],
  "page": 0,
  "size": 12,
  "totalElements": 1,
  "totalPages": 1
}
```

Средняя оценка и количество отзывов вычисляются
на основании таблицы product_reviews.

При отсутствии отзывов:

- averageRating = 0.
- reviewCount = 0.

В каталоге отображаются только активные изделия,
относящиеся к активным категориям.

Сортировка по цене и наименованию не предусмотрена.

### 9.3. Получение карточки изделия

GET /products/1

```json
{
  "id": "1",
  "categoryId": "1",
  "categoryName": "Диваны",
  "name": "Диван Comfort",
  "description": "Диван с индивидуальным выбором размеров и материала.",
  "basePrice": 45000.00,
  "warranty": "18 месяцев",
  "averageRating": 4.8,
  "reviewCount": 12,
  "isActive": true,
  "images": [
    {
      "id": "1",
      "imageUrl": "/images/products/comfort.jpg",
      "isMain": true,
      "displayOrder": 0
    }
  ],
  "materials": [
    {
      "id": "1",
      "name": "Велюр",
      "description": "Мягкая мебельная ткань",
      "priceModifier": 3000.00
    }
  ],
  "colors": [
    {
      "id": "1",
      "name": "Серый",
      "hexCode": "#808080",
      "priceModifier": 0.00
    }
  ],
  "parameters": [
    {
      "id": "1",
      "name": "Ширина",
      "unit": "см",
      "isRequired": true,
      "values": [
        {
          "id": "1",
          "value": "200",
          "priceModifier": 0.00,
          "isDefault": true
        },
        {
          "id": "2",
          "value": "240",
          "priceModifier": 5000.00,
          "isDefault": false
        }
      ]
    }
  ],
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T10:00:00Z"
}
```

Материалы изделия определяются таблицей product_materials.

Цвета изделия определяются таблицей product_colors.

Индивидуальные параметры определяются таблицами:

- product_parameters.
- product_parameter_values.

Изображения определяются таблицей product_images.

Изображения возвращаются в порядке displayOrder.

Отдельные эндпоинты материалов, цветов, параметров
и изображений возвращают соответствующие массивы
из структуры карточки изделия.

### 9.4. Расчёт предварительной стоимости

POST /products/1/calculate-price

Тело запроса:

```json
{
  "materialId": "1",
  "colorId": "1",
  "parameterValueIds": ["2"],
  "quantity": 2
}
```

Успешный ответ: 200 OK.

```json
{
  "productId": "1",
  "basePrice": 45000.00,
  "materialPriceModifier": 3000.00,
  "colorPriceModifier": 0.00,
  "parametersPriceModifier": 5000.00,
  "unitPrice": 53000.00,
  "quantity": 2,
  "totalPrice": 106000.00
}
```

Формула расчёта стоимости единицы изделия:

```text
unitPrice =
    basePrice
    + materialPriceModifier
    + colorPriceModifier
    + sum(parameterPriceModifiers)
```

Формула расчёта общей стоимости:

```text
totalPrice = unitPrice * quantity
```

Правила расчёта:

- Материал должен быть доступен для выбранного изделия.
- Цвет должен быть доступен для выбранного изделия.
- Значения параметров должны относиться к выбранному изделию.
- Для каждого параметра выбирается не более одного значения.
- Все обязательные параметры должны быть выбраны.
- Количество изделий должно быть больше нуля.
- Рассчитанная стоимость не может быть отрицательной.
- Денежные значения округляются до двух знаков после запятой.
- Сервер самостоятельно проверяет и рассчитывает стоимость.

Стоимость, рассчитанная на стороне клиента,
не является доверенным источником данных.

## 10. Избранное

### 10.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /favorites | Получение избранных изделий | USER |
| POST | /favorites | Добавление в избранное | USER |
| DELETE | /favorites/{productId} | Удаление из избранного | USER |

### 10.2. Получение избранного

GET /favorites

```json
[
  {
    "id": "1",
    "product": {
      "id": "1",
      "categoryId": "1",
      "name": "Диван Comfort",
      "basePrice": 45000.00,
      "mainImageUrl": "/images/products/comfort.jpg",
      "averageRating": 4.8,
      "reviewCount": 12,
      "isActive": true
    },
    "createdAt": "2026-12-24T10:00:00Z"
  }
]
```

### 10.3. Добавление в избранное

POST /favorites

```json
{
  "productId": "1"
}
```

Успешный ответ: 201 Created.

Возвращается созданная запись избранного.

При повторном добавлении возвращается 409 Conflict.

### 10.4. Удаление из избранного

DELETE /favorites/1

Успешный ответ: 204 No Content.

Пользователь может управлять только своим избранным.

## 11. Корзина

### 11.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /cart | Получение корзины | USER |
| POST | /cart/items | Добавление изделия | USER |
| PATCH | /cart/items/{cartItemId} | Изменение позиции | USER |
| DELETE | /cart/items/{cartItemId} | Удаление позиции | USER |
| DELETE | /cart | Очистка корзины | USER |

### 11.2. Получение корзины

GET /cart

```json
{
  "items": [
    {
      "id": "1",
      "productId": "1",
      "productName": "Диван Comfort",
      "imageUrl": "/images/products/comfort.jpg",
      "materialId": "1",
      "materialName": "Велюр",
      "colorId": "1",
      "colorName": "Серый",
      "colorHexCode": "#808080",
      "isAvailable": true,
      "quantity": 2,
      "calculatedPrice": 53000.00,
      "totalPrice": 106000.00,
      "parameters": [
        {
          "parameterId": "1",
          "parameterValueId": "2",
          "name": "Ширина",
          "value": "240",
          "unit": "см",
          "priceModifier": 5000.00
        }
      ],
      "createdAt": "2026-12-24T10:00:00Z",
      "updatedAt": "2026-12-24T10:00:00Z"
    }
  ],
  "totalQuantity": 2,
  "totalPrice": 106000.00
}
```

Каждый элемент массива items имеет формат CartItem. Этот же DTO возвращается
при добавлении и изменении позиции. Два поля вычисляются по связанным данным
и обязательны во всех ответах с CartItem.

- isAvailable (boolean) показывает доступность всей сохранённой конфигурации.
  Изделие и категория должны быть активны, материал и цвет должны быть активны
  и доступны для изделия. Выбранные значения параметров должны существовать
  и относиться к изделию. Все обязательные параметры должны быть заполнены.
  Недоступная позиция остаётся в корзине с isAvailable = false и блокирует
  переход к оформлению до исправления или удаления.
- colorHexCode (string | null) содержит значение colors.hex_code выбранного
  цвета в формате #RRGGBB. Если недоступный цвет невозможно определить,
  возвращается null без подстановки другого цвета.

Эти поля не сохраняются в cart_items и не передаются в теле POST или PATCH.

Поле calculatedPrice соответствует предварительной
стоимости одной единицы изделия.

Поле totalPrice вычисляется как calculatedPrice * quantity.

### 11.3. Добавление изделия

POST /cart/items

```json
{
  "productId": "1",
  "materialId": "1",
  "colorId": "1",
  "quantity": 2,
  "parameterValueIds": ["2"]
}
```

Успешный ответ: 201 Created.

Возвращается созданная позиция CartItem в формате элемента items из примера 11.2, включая isAvailable и colorHexCode.

Сервер самостоятельно рассчитывает стоимость изделия.

Выбранные параметры сохраняются
в таблице cart_item_parameters.

### 11.4. Изменение позиции корзины

PATCH /cart/items/1

```json
{
  "quantity": 3
}
```

Также допускается изменение конфигурации изделия:

```json
{
  "materialId": "1",
  "colorId": "1",
  "parameterValueIds": ["1"],
  "quantity": 1
}
```

Успешный ответ: 200 OK.

Возвращается обновлённая позиция CartItem в формате элемента items из примера 11.2, включая isAvailable и colorHexCode.

### 11.5. Удаление позиции

DELETE /cart/items/1

Успешный ответ: 204 No Content.

### 11.6. Очистка корзины

DELETE /cart

Успешный ответ: 204 No Content.

Пользователь может управлять только собственной корзиной.

## 12. Заявки на изготовление мебели

В REST API заявки представлены ресурсом orders.

### 12.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /orders | Получение заявок пользователя | USER |
| GET | /orders/{orderId} | Получение заявки | USER |
| POST | /orders/calculate-price | Расчёт стоимости заявки | USER |
| POST | /orders | Создание заявки | USER |
| PATCH | /orders/{orderId}/cancel | Отмена заявки | USER |
| GET | /orders/{orderId}/history | История статусов | USER |
| GET | /orders/{orderId}/attachments | Получение вложений | USER |
| GET | /orders/{orderId}/attachments/{attachmentId}/download | Получение файла | USER |

### 12.2. Способы получения

| Значение | Назначение |
|---|---|
| PICKUP | Самовывоз |
| DELIVERY | Доставка |

При выборе DELIVERY необходимо указать адрес доставки.

При выборе PICKUP адрес доставки не требуется.

### 12.3. Статусы заявки

| Значение | Отображаемое название |
|---|---|
| PENDING | Создана |
| UNDER_REVIEW | На рассмотрении |
| CONFIRMED | Принята |
| IN_PRODUCTION | В производстве |
| READY | Готова |
| PICKED_UP | Выдана |
| DELIVERED | Доставлена |
| REJECTED | Отклонена |
| CANCELLED | Отменена |

Начальный статус заявки — PENDING.

### 12.4. Расчёт предварительной стоимости заявки

POST /orders/calculate-price

```json
{
  "cartItemIds": ["1"],
  "deliveryType": "DELIVERY",
  "deliveryAddress": "Москва, ул. Примерная, д. 10",
  "assemblyRequired": true
}
```

Пример ответа:

```json
{
  "calculationId": "c14202cd-7b6f-4fa2-bbf9-40a909b1f5dd",
  "itemsPrice": 106000.00,
  "deliveryPrice": 2000.00,
  "assemblyPrice": 5300.00,
  "totalPrice": 113300.00
}
```

Формула расчёта:

```text
totalPrice =
    sum(orderItemTotalPrices)
    + deliveryPrice
    + assemblyPrice
```

При самовывозе стоимость доставки равна нулю.

Если сборка не требуется, стоимость сборки равна нулю.

Тарифы доставки и сборки определяются бизнес-логикой
серверной части.

Сборка доступна только с доставкой. При переходе на самовывоз клиент
отключает сборку. Для PICKUP запрос с assemblyRequired = true недопустим.
В Mock API действуют демонстрационные тарифы. Доставка стоит 2 000 ₽
за заявку. Сборка стоит 5% от itemsPrice с математическим округлением
до копеек. Расчёт выполняется в целых копейках, без включения доставки
в базу расчёта сборки.

Сервис возвращает обязательный calculationId (string). Он связывает
расчёт с покупателем, выбранными позициями, их конфигурациями,
количеством, актуальными ценами, способом получения, адресом и сборкой.

### 12.5. Создание заявки

POST /orders

Content-Type: multipart/form-data

Запрос содержит:

- data — JSON с информацией о заявке.
- attachments — файлы, относящиеся ко всей заявке.
- itemAttachments_{cartItemId} — файлы конкретного изделия.

Пример содержимого части data:

```json
{
  "calculationId": "c14202cd-7b6f-4fa2-bbf9-40a909b1f5dd",
  "customerName": "Иван Иванов",
  "customerEmail": "ivan@example.com",
  "customerPhone": "+79990000000",
  "deliveryType": "DELIVERY",
  "deliveryAddress": "Москва, ул. Примерная, д. 10",
  "assemblyRequired": true,
  "comment": "Позвонить перед доставкой.",
  "items": [
    {
      "cartItemId": "1",
      "comment": "Необходимо усилить каркас."
    }
  ]
}
```

Успешный ответ: 201 Created.

```json
{
  "id": "1",
  "orderNumber": "FS-2026-000001",
  "status": "PENDING",
  "customerName": "Иван Иванов",
  "customerEmail": "ivan@example.com",
  "customerPhone": "+79990000000",
  "deliveryType": "DELIVERY",
  "deliveryAddress": "Москва, ул. Примерная, д. 10",
  "assemblyRequired": true,
  "deliveryPrice": 2000.00,
  "assemblyPrice": 5300.00,
  "totalPrice": 113300.00,
  "comment": "Позвонить перед доставкой.",
  "rejectionReason": null,
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T10:00:00Z"
}
```

Правила создания заявки:

- Поле calculationId (string) обязательно в части data. При создании
  заявки сервер повторно проверяет принадлежность и актуальность расчёта.
  Изменение состава, конфигурации, количества, цен или условий получения,
  чужой, неизвестный или уже использованный расчёт приводят к HTTP 409
  ORDER_CALCULATION_OUTDATED. Заявка не создаётся, корзина сохраняется.
  Клиент обновляет расчёт и запрашивает повторное подтверждение.
- После успешного создания расчёт нельзя использовать повторно.
  calculationId не сохраняется в orders. В Spring Boot нужны серверное
  хранение или защищённая проверка расчётов, ограничение срока их
  действия и атомарная проверка в транзакции создания заявки.
- Адрес доставки содержит до 500 символов. Общий и каждый индивидуальный
  комментарий содержат до 2 000 символов. Длина считается после удаления
  пробелов в начале и конце строки. Для каждого вложения разрешены JPEG,
  PNG, WebP и PDF до 10 МБ без ограничения количества и общего размера.
  Mock API сохраняет только метаданные без возможности скачивания.
- Пользователь должен быть авторизован.
- Заявка должна содержать хотя бы одно изделие.
- Все позиции корзины должны принадлежать пользователю.
- Повторение идентификаторов позиций не допускается.
- Контактные данные должны быть заполнены.
- При доставке необходимо указать адрес.
- Сервер самостоятельно рассчитывает стоимость.
- Номер заявки формируется сервером.
- Начальный статус устанавливается сервером.
- Параметры изделий сохраняются в заявке.
- При создании заявки сохраняется история начального статуса.
- После успешного создания заявки использованные позиции
  удаляются из корзины.
- Операции с базой данных выполняются в рамках транзакции.
- Онлайн-оплата не выполняется.

### 12.6. Получение списка заявок

GET /orders?page=0&size=10

Дополнительные параметры:

| Параметр | Назначение |
|---|---|
| status | Фильтрация по статусу |
| page | Номер страницы |
| size | Количество элементов |

Пример ответа:

```json
{
  "content": [
    {
      "id": "1",
      "orderNumber": "FS-2026-000001",
      "status": "PENDING",
      "totalPrice": 113300.00,
      "deliveryType": "DELIVERY",
      "assemblyRequired": true,
      "itemCount": 2,
      "createdAt": "2026-12-24T10:00:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

Пользователь получает только собственные заявки.

Поле itemCount содержит суммарное количество изделий.

### 12.7. Получение подробной информации о заявке

GET /orders/1

```json
{
  "id": "1",
  "orderNumber": "FS-2026-000001",
  "customerName": "Иван Иванов",
  "customerEmail": "ivan@example.com",
  "customerPhone": "+79990000000",
  "status": "PENDING",
  "deliveryType": "DELIVERY",
  "deliveryAddress": "Москва, ул. Примерная, д. 10",
  "assemblyRequired": true,
  "deliveryPrice": 2000.00,
  "assemblyPrice": 5300.00,
  "totalPrice": 113300.00,
  "comment": "Позвонить перед доставкой.",
  "rejectionReason": null,
  "items": [
    {
      "id": "1",
      "productId": "1",
      "productName": "Диван Comfort",
      "materialName": "Велюр",
      "colorName": "Серый",
      "quantity": 2,
      "unitPrice": 53000.00,
      "totalPrice": 106000.00,
      "comment": "Необходимо усилить каркас.",
      "parameters": [
        {
          "id": "1",
          "parameterName": "Ширина",
          "parameterValue": "240",
          "unit": "см",
          "priceModifier": 5000.00
        }
      ],
      "attachments": [
        {
          "id": "1",
          "fileName": "sketch.jpg",
          "fileUrl": "/api/orders/1/attachments/1/download",
          "fileType": "image/jpeg",
          "uploadedAt": "2026-12-24T10:00:00Z"
        }
      ]
    }
  ],
  "attachments": [],
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T10:00:00Z"
}
```

Наименования изделий, материалов, цветов, параметры
и стоимость сохраняются в заявке на момент оформления.

Последующее изменение каталога не должно изменять
сохранённые характеристики оформленной заявки.

### 12.8. Отмена заявки

PATCH /orders/1/cancel

```json
{
  "comment": "Покупатель передумал."
}
```

Успешный ответ: 200 OK.

Возвращается обновлённая заявка.

Отмена допускается в следующих статусах:

- PENDING.
- UNDER_REVIEW.
- CONFIRMED.

После начала изготовления отмена заявки покупателем
не допускается.

При успешной отмене устанавливается статус CANCELLED.

Изменение статуса сохраняется в истории.

### 12.9. История изменения статусов

GET /orders/1/history

```json
[
  {
    "id": "1",
    "previousStatus": null,
    "newStatus": "PENDING",
    "comment": "Заявка создана покупателем",
    "changedAt": "2026-12-24T10:00:00Z"
  },
  {
    "id": "2",
    "previousStatus": "PENDING",
    "newStatus": "UNDER_REVIEW",
    "comment": "Заявка принята на рассмотрение.",
    "changedAt": "2026-12-24T11:00:00Z"
  }
]
```

История формируется на основании таблицы
order_status_history.

Идентификатор changedBy сохраняется в базе данных,
но не обязательно возвращается покупателю.

### 12.10. Получение вложений

GET /orders/1/attachments

```json
[
  {
    "id": "1",
    "orderId": "1",
    "orderItemId": "1",
    "fileName": "sketch.jpg",
    "fileUrl": "/api/orders/1/attachments/1/download",
    "fileType": "image/jpeg",
    "uploadedAt": "2026-12-24T10:00:00Z"
  }
]
```

Если orderItemId равен null, файл относится
ко всей заявке.

При получении файла сервер проверяет принадлежность
вложения соответствующей заявке и права пользователя.

## 13. Отзывы и рейтинг

### 13.1. Эндпоинты

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| GET | /products/{productId}/reviews | Получение отзывов | PUBLIC |
| POST | /products/{productId}/reviews | Добавление отзыва | USER |
| PATCH | /products/{productId}/reviews/{reviewId} | Редактирование отзыва | USER |

### 13.2. Получение отзывов

GET /products/1/reviews?page=0&size=10

Запрос доступен гостям. Для авторизованного пользователя
клиент передаёт JWT в заголовке `Authorization: Bearer <token>`.

DTO отзыва содержит обязательное логическое поле `isOwn`.
Сервер сравнивает идентификатор пользователя из проверенного
токена с `product_reviews.user_id`. Для своего отзыва
возвращается `true`, для чужого отзыва и для гостя — `false`.
Поле вычисляется при формировании ответа и не хранится в базе данных.

```json
{
  "content": [
    {
      "id": "1",
      "productId": "1",
      "authorName": "Иван И.",
      "isOwn": false,
      "rating": 5,
      "comment": "Отличное качество мебели.",
      "createdAt": "2026-12-24T10:00:00Z",
      "updatedAt": "2026-12-24T10:00:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

Персональные контактные данные авторов отзывов
не возвращаются.

### 13.3. Добавление отзыва

POST /products/1/reviews

```json
{
  "rating": 5,
  "comment": "Отличное качество мебели."
}
```

Успешный ответ: 201 Created.

Возвращается созданный отзыв.

```json
{
  "id": "1",
  "productId": "1",
  "authorName": "Иван И.",
  "isOwn": true,
  "rating": 5,
  "comment": "Отличное качество мебели.",
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T10:00:00Z"
}
```

### 13.4. Редактирование отзыва

PATCH /products/1/reviews/1

```json
{
  "rating": 4,
  "comment": "Хорошее качество мебели."
}
```

Успешный ответ: 200 OK.

Возвращается обновлённый отзыв.

```json
{
  "id": "1",
  "productId": "1",
  "authorName": "Иван И.",
  "isOwn": true,
  "rating": 4,
  "comment": "Хорошее качество мебели.",
  "createdAt": "2026-12-24T10:00:00Z",
  "updatedAt": "2026-12-24T11:00:00Z"
}
```

Правила:

- Оценка должна находиться в диапазоне от 1 до 5.
- Пользователь может оставить один отзыв на изделие.
- Пользователь может редактировать только собственный отзыв.
- Поле `isOwn` используется клиентом для отображения кнопки
  редактирования и не входит в тела запросов POST и PATCH.
  При каждом PATCH сервер самостоятельно проверяет принадлежность
  отзыва указанному изделию и авторизованному пользователю.
- При повторном создании отзыва возвращается 409 Conflict.
- Средний рейтинг рассчитывается на основании отзывов.

## 14. Запрос предварительного расчёта с главной страницы

### 14.1. Эндпоинт

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| POST | /estimate-requests | Отправка запроса на расчёт | PUBLIC |

### 14.2. Формат запроса

POST /estimate-requests

Content-Type: multipart/form-data

Запрос содержит:

- data — JSON с контактными данными и описанием.
- attachments — изображения или эскизы.

Пример содержимого части data:

```json
{
  "customerName": "Иван Иванов",
  "customerEmail": "ivan@example.com",
  "customerPhone": "+79990000000",
  "description": "Необходимо изготовить угловой диван."
}
```

Успешный ответ: 202 Accepted.

```json
{
  "message": "Запрос на расчёт стоимости принят."
}
```

Данный эндпоинт предназначен для формы
предварительного расчёта с главной страницы.

В текущей физической модели базы данных отсутствует
отдельная таблица для подобных запросов.

На этапе Mock API операция имитируется.

Способ обработки и хранения запросов необходимо
согласовать перед реализацией серверной части.

## 15. Административное API

Все административные эндпоинты имеют префикс /admin.

Доступ предоставляется только пользователям
с ролью ADMIN.

### 15.1. Управление категориями

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/categories | Получение всех категорий |
| GET | /admin/categories/{categoryId} | Получение категории |
| POST | /admin/categories | Создание категории |
| PUT | /admin/categories/{categoryId} | Обновление категории |
| PATCH | /admin/categories/{categoryId}/visibility | Изменение активности |
| DELETE | /admin/categories/{categoryId} | Удаление категории |

Пример создания категории:

```json
{
  "name": "Диваны",
  "description": "Диваны на заказ",
  "imageUrl": "/images/categories/sofas.jpg",
  "isActive": true
}
```

### 15.2. Управление материалами

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/materials | Получение материалов |
| GET | /admin/materials/{materialId} | Получение материала |
| POST | /admin/materials | Создание материала |
| PUT | /admin/materials/{materialId} | Обновление материала |
| PATCH | /admin/materials/{materialId}/visibility | Изменение активности |
| DELETE | /admin/materials/{materialId} | Удаление материала |

Пример создания материала:

```json
{
  "name": "Велюр",
  "description": "Мягкая мебельная ткань",
  "isActive": true
}
```

### 15.3. Управление цветами

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/colors | Получение цветов |
| GET | /admin/colors/{colorId} | Получение цвета |
| POST | /admin/colors | Создание цвета |
| PUT | /admin/colors/{colorId} | Обновление цвета |
| PATCH | /admin/colors/{colorId}/visibility | Изменение активности |
| DELETE | /admin/colors/{colorId} | Удаление цвета |

Пример создания цвета:

```json
{
  "name": "Серый",
  "hexCode": "#808080",
  "isActive": true
}
```

### 15.4. Управление изделиями

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/products | Получение всех изделий |
| GET | /admin/products/{productId} | Получение изделия |
| POST | /admin/products | Создание изделия |
| PUT | /admin/products/{productId} | Обновление изделия |
| PATCH | /admin/products/{productId}/visibility | Изменение активности |
| DELETE | /admin/products/{productId} | Удаление изделия |

Пример создания изделия:

```json
{
  "categoryId": "1",
  "name": "Диван Comfort",
  "description": "Диван с индивидуальными параметрами.",
  "basePrice": 45000.00,
  "warranty": "18 месяцев",
  "isActive": true
}
```

Пример изменения активности:

```json
{
  "isActive": false
}
```

Администратор может получать как активные,
так и неактивные изделия.

Физическое удаление связанных записей допускается
только при отсутствии зависимостей.

При наличии зависимостей возвращается 409 Conflict.

Для скрытия изделия используется isActive.

### 15.5. Управление материалами изделия

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/products/{productId}/materials | Получение материалов |
| PUT | /admin/products/{productId}/materials | Обновление списка материалов |

Пример запроса:

```json
{
  "materials": [
    {
      "materialId": "1",
      "priceModifier": 3000.00
    },
    {
      "materialId": "2",
      "priceModifier": 0.00
    }
  ]
}
```

Данные сохраняются в таблице product_materials.

PUT заменяет текущий набор доступных материалов.

### 15.6. Управление цветами изделия

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/products/{productId}/colors | Получение цветов |
| PUT | /admin/products/{productId}/colors | Обновление списка цветов |

Пример запроса:

```json
{
  "colors": [
    {
      "colorId": "1",
      "priceModifier": 0.00
    },
    {
      "colorId": "2",
      "priceModifier": 1000.00
    }
  ]
}
```

Данные сохраняются в таблице product_colors.

PUT заменяет текущий набор доступных цветов.

### 15.7. Управление изображениями изделия

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/products/{productId}/images | Получение изображений |
| POST | /admin/products/{productId}/images | Добавление изображения |
| PATCH | /admin/products/{productId}/images/{imageId} | Изменение изображения |
| DELETE | /admin/products/{productId}/images/{imageId} | Удаление изображения |

Для добавления изображения используется multipart/form-data.

Поля запроса:

- file — изображение.
- isMain — признак основного изображения.
- displayOrder — порядок отображения.

Пример изменения изображения:

```json
{
  "isMain": true,
  "displayOrder": 0
}
```

Данные сохраняются в таблице product_images.

Изделие может иметь только одно основное изображение.

### 15.8. Управление параметрами изделия

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/products/{productId}/parameters | Получение параметров |
| POST | /admin/products/{productId}/parameters | Создание параметра |
| PUT | /admin/products/{productId}/parameters/{parameterId} | Обновление параметра |
| DELETE | /admin/products/{productId}/parameters/{parameterId} | Удаление параметра |

Пример создания параметра:

```json
{
  "name": "Ширина",
  "unit": "см",
  "isRequired": true
}
```

Данные сохраняются в таблице product_parameters.

### 15.9. Управление значениями параметров

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/parameters/{parameterId}/values | Получение значений |
| POST | /admin/parameters/{parameterId}/values | Создание значения |
| PUT | /admin/parameters/{parameterId}/values/{valueId} | Обновление значения |
| DELETE | /admin/parameters/{parameterId}/values/{valueId} | Удаление значения |

Пример создания значения:

```json
{
  "value": "240",
  "priceModifier": 5000.00,
  "isDefault": false
}
```

Данные сохраняются в таблице product_parameter_values.

Для одного параметра допускается не более
одного значения по умолчанию.

Удаление значений, используемых в корзинах,
не допускается без обработки зависимостей.

### 15.10. Управление заявками

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/orders | Получение всех заявок |
| GET | /admin/orders/{orderId} | Получение заявки |
| PATCH | /admin/orders/{orderId}/status | Изменение статуса |
| GET | /admin/orders/{orderId}/history | История статусов |
| GET | /admin/orders/{orderId}/attachments | Получение вложений |
| GET | /admin/orders/{orderId}/attachments/{attachmentId}/download | Получение файла |

Параметры получения списка заявок:

| Параметр | Назначение |
|---|---|
| status | Фильтрация по статусу |
| search | Поиск по номеру заявки и контактным данным |
| userId | Фильтрация по покупателю |
| deliveryType | Фильтрация по способу получения |
| page | Номер страницы |
| size | Количество элементов |

Пример изменения статуса:

```json
{
  "status": "CONFIRMED",
  "comment": "Заявка согласована с покупателем."
}
```

Пример отклонения заявки:

```json
{
  "status": "REJECTED",
  "rejectionReason": "Невозможно изготовить изделие по указанным параметрам.",
  "comment": "Заявка рассмотрена."
}
```

Успешный ответ: 200 OK.

Возвращается обновлённая заявка.

Правила изменения статуса:

- При отклонении заявки необходимо указать причину.
- Каждое изменение статуса сохраняется в истории.
- Идентификатор администратора определяется по JWT.
- Предыдущий статус определяется сервером.
- Недопустимые переходы между статусами запрещены.

Допустимые переходы:

| Текущий статус | Допустимые следующие статусы |
|---|---|
| PENDING | UNDER_REVIEW, CONFIRMED, REJECTED, CANCELLED |
| UNDER_REVIEW | CONFIRMED, REJECTED, CANCELLED |
| CONFIRMED | IN_PRODUCTION, CANCELLED |
| IN_PRODUCTION | READY |
| READY | PICKED_UP, DELIVERED |
| PICKED_UP | Нет |
| DELIVERED | Нет |
| REJECTED | Нет |
| CANCELLED | Нет |

Статус PICKED_UP допускается при способе получения PICKUP.

Статус DELIVERED допускается при способе получения DELIVERY.

### 15.11. Управление покупателями

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/users | Получение списка покупателей |
| GET | /admin/users/{userId} | Получение информации о покупателе |
| GET | /admin/users/{userId}/orders | Получение заявок покупателя |

Параметры запроса:

- search.
- isActive.
- page.
- size.

Пример ответа:

```json
{
  "content": [
    {
      "id": "1",
      "firstName": "Иван",
      "lastName": "Иванов",
      "email": "ivan@example.com",
      "phone": "+79990000000",
      "role": "USER",
      "isActive": true,
      "createdAt": "2026-12-24T10:00:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 1,
  "totalPages": 1
}
```

Пароли и хеши паролей не возвращаются.

### 15.12. Статистика

| Метод | Эндпоинт | Назначение |
|---|---|---|
| GET | /admin/statistics | Получение основной статистики |

Пример ответа:

```json
{
  "totalUsers": 120,
  "totalProducts": 85,
  "activeProducts": 78,
  "totalCategories": 8,
  "totalOrders": 42,
  "pendingOrders": 10,
  "underReviewOrders": 5,
  "confirmedOrders": 4,
  "inProductionOrders": 8,
  "readyOrders": 3,
  "completedOrders": 9,
  "rejectedOrders": 2,
  "cancelledOrders": 1,
  "totalReviews": 64,
  "completedOrdersTotalPrice": 1450000.00
}
```

Статистика рассчитывается на основании существующих
таблиц базы данных.

Отдельная таблица для хранения статистики не требуется.

К завершённым заявкам относятся заявки
со статусами PICKED_UP и DELIVERED.

Поле completedOrdersTotalPrice содержит сумму стоимости
завершённых заявок и не является подтверждённой выручкой.

## 16. Загрузка файлов

Для передачи файлов используется multipart/form-data.

Предусматривается загрузка:

- Изображений категорий.
- Изображений изделий.
- Изображений и эскизов к заявкам.
- Изображений и эскизов к отдельным изделиям.
- Изображений для запроса предварительного расчёта.

Дополнительный административный эндпоинт:

| Метод | Эндпоинт | Назначение | Доступ |
|---|---|---|---|
| POST | /admin/uploads/images | Загрузка изображения | ADMIN |

Пример ответа:

```json
{
  "fileName": "sofas.jpg",
  "fileUrl": "/images/categories/sofas.jpg",
  "fileType": "image/jpeg"
}
```

Допустимые форматы:

- JPEG.
- PNG.
- WEBP.
- PDF — для эскизов и вложений заявок.

Максимальный размер одного файла — 10 МБ.

Сервер должен проверять:

- Размер файла.
- Допустимый формат.
- Фактическое содержимое файла.
- Права доступа пользователя.

Для хранения файлов используется отдельное файловое
хранилище, а в PostgreSQL сохраняются метаданные
и ссылки на файлы.

Конкретный механизм файлового хранения определяется
на этапе реализации backend.

## 17. Пагинация

Для списков большого объёма используется пагинация.

Параметры:

- page — номер страницы, начиная с 0.
- size — количество элементов на странице.

Значения по умолчанию:

- page = 0.
- size = 20.
- Максимальный size = 100.

Формат ответа:

```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 0,
  "totalPages": 0
}
```

Данный формат используется для:

- Каталога изделий.
- Списка заявок.
- Списка покупателей.
- Списка отзывов.
- Административных списков изделий.

Для небольших справочников допускается возвращение массива.

## 18. HTTP-статусы

| Код | Назначение |
|---|---|
| 200 OK | Операция успешно выполнена |
| 201 Created | Ресурс успешно создан |
| 202 Accepted | Запрос принят на обработку |
| 204 No Content | Операция выполнена без тела ответа |
| 400 Bad Request | Некорректный запрос |
| 401 Unauthorized | Пользователь не авторизован |
| 403 Forbidden | Недостаточно прав доступа |
| 404 Not Found | Ресурс не найден |
| 409 Conflict | Конфликт данных или состояния |
| 413 Payload Too Large | Превышен размер файла |
| 415 Unsupported Media Type | Неподдерживаемый формат |
| 422 Unprocessable Content | Нарушение бизнес-правил |
| 429 Too Many Requests | Превышено количество запросов |
| 500 Internal Server Error | Внутренняя ошибка сервера |
| 503 Service Unavailable | Сервис временно недоступен |

Для успешных операций создания ресурсов используется 201.

Для успешных операций обновления используется 200
с обновлённым ресурсом либо 204, если ответ не требуется.

Для успешного удаления используется 204.

## 19. Обработка ошибок

Все ошибки REST API должны иметь единый формат.

Пример ошибки валидации:

```json
{
  "timestamp": "2026-12-24T10:00:00Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Проверьте введённые данные.",
  "path": "/api/auth/register",
  "fieldErrors": [
    {
      "field": "email",
      "message": "Некорректный адрес электронной почты."
    },
    {
      "field": "password",
      "message": "Пароль должен содержать не менее 8 символов."
    }
  ]
}
```

Пример ошибки бизнес-логики:

```json
{
  "timestamp": "2026-12-24T10:00:00Z",
  "status": 409,
  "code": "EMAIL_ALREADY_EXISTS",
  "message": "Пользователь с такой электронной почтой уже существует.",
  "path": "/api/auth/register",
  "fieldErrors": []
}
```

Основные коды ошибок:

| Код | Назначение |
|---|---|
| VALIDATION_ERROR | Ошибка валидации |
| INVALID_CREDENTIALS | Неверные данные авторизации |
| EMAIL_ALREADY_EXISTS | Электронная почта уже используется |
| ACCOUNT_DISABLED | Учётная запись неактивна |
| UNAUTHORIZED | Требуется авторизация |
| TOKEN_EXPIRED | Истёк срок действия токена |
| INVALID_RESET_TOKEN | Некорректный токен восстановления |
| ACCESS_DENIED | Недостаточно прав |
| RESOURCE_NOT_FOUND | Ресурс не найден |
| PRODUCT_NOT_AVAILABLE | Изделие недоступно |
| INVALID_MATERIAL | Недопустимый материал |
| INVALID_COLOR | Недопустимый цвет |
| INVALID_PARAMETER | Недопустимый параметр |
| REQUIRED_PARAMETER_MISSING | Не выбран обязательный параметр |
| INVALID_QUANTITY | Некорректное количество |
| INVALID_PRICE | Некорректная стоимость |
| FAVORITE_ALREADY_EXISTS | Изделие уже в избранном |
| CART_EMPTY | Корзина пуста |
| INVALID_DELIVERY_ADDRESS | Некорректный адрес доставки |
| ORDER_CALCULATION_OUTDATED | Расчёт заявки устарел или недоступен. Требуется новый расчёт и подтверждение |
| INVALID_ORDER_STATUS | Недопустимый статус заявки |
| ORDER_CANNOT_BE_CANCELLED | Отмена заявки невозможна |
| REJECTION_REASON_REQUIRED | Не указана причина отклонения |
| REVIEW_ALREADY_EXISTS | Отзыв уже существует |
| RESOURCE_IN_USE | Ресурс используется другими сущностями |
| INVALID_FILE_TYPE | Недопустимый формат файла |
| FILE_TOO_LARGE | Превышен размер файла |
| INTERNAL_ERROR | Внутренняя ошибка сервера |

Сообщения, предназначенные для пользователя,
должны возвращаться на русском языке.

Технические сведения об исключениях, SQL-запросах
и внутреннем устройстве сервера клиенту не передаются.

## 20. Безопасность

Для аутентификации и авторизации используется
Spring Security и JWT.

При обращении к защищённым эндпоинтам клиент передаёт:

```http
Authorization: Bearer <accessToken>
```

Серверная часть должна обеспечивать:

- Проверку подписи JWT.
- Проверку срока действия JWT.
- Проверку активности пользователя.
- Разграничение доступа по ролям.
- Проверку принадлежности пользовательских ресурсов.
- Проверку входных данных.
- Безопасное хеширование паролей.
- Защиту от несанкционированного доступа.
- Ограничение количества запросов авторизации.
- Безопасную обработку загружаемых файлов.
- Использование HTTPS в рабочем окружении.
- Настройку CORS для разрешённых источников.

Пользователь не может получать или изменять:

- Профили других пользователей.
- Чужие позиции корзины.
- Чужие избранные изделия.
- Чужие заявки.
- Чужие вложения.
- Чужие отзывы.

Ограничения доступа на стороне frontend
не заменяют серверные проверки.

## 21. Соответствие REST API структуре базы данных

| Таблица | Ресурс REST API |
|---|---|
| users | /auth, /users, /admin/users |
| categories | /categories, /admin/categories |
| products | /products, /admin/products |
| materials | /materials, /admin/materials |
| colors | /colors, /admin/colors |
| product_materials | /products/{id}/materials |
| product_colors | /products/{id}/colors |
| product_images | /products/{id}/images |
| product_parameters | /products/{id}/parameters |
| product_parameter_values | /admin/parameters/{id}/values |
| favorite_items | /favorites |
| cart_items | /cart/items |
| cart_item_parameters | /cart/items |
| orders | /orders, /admin/orders |
| order_items | /orders |
| order_item_parameters | /orders |
| order_attachments | /orders/{id}/attachments |
| order_status_history | /orders/{id}/history |
| product_reviews | /products/{id}/reviews |

Не требуется создавать отдельный REST-ресурс
для каждой таблицы базы данных.

Связанные сущности могут возвращаться
в составе агрегированного DTO.

## 22. Организация клиентских сервисов

В клиентской части предусматриваются сервисы:

| Сервис | Назначение |
|---|---|
| AuthService | Регистрация и авторизация |
| UserService | Управление профилем |
| CategoryService | Получение категорий |
| ProductService | Каталог и расчёт стоимости |
| MaterialService | Получение материалов |
| ColorService | Получение цветов |
| FavoriteService | Управление избранным |
| CartService | Управление корзиной |
| OrderService | Управление заявками |
| ReviewService | Управление отзывами |
| EstimateRequestService | Запрос предварительного расчёта |
| AdminService | Административные операции |

Компоненты пользовательского интерфейса
не должны напрямую выполнять HTTP-запросы.

Все запросы выполняются через сервисный слой.

## 23. Реализация Mock API

На текущем этапе серверная часть не реализуется.

Для работы клиентской части используется Mock API.

Mock API должен соответствовать настоящей спецификации
REST API по структуре данных и бизнес-правилам.

Необходимо обеспечить:

- Асинхронное выполнение операций.
- Получение тестовых данных.
- Регистрацию тестовых пользователей.
- Имитацию авторизации.
- Имитацию восстановления пароля.
- Получение каталога изделий.
- Поиск и фильтрацию.
- Расчёт стоимости изделий.
- Управление избранным.
- Управление корзиной.
- Оформление заявок.
- Изменение статусов заявок.
- Просмотр истории заявок.
- Управление отзывами.
- Имитацию загрузки файлов.
- Работу административных функций.
- Обработку ошибок.
- Сохранение тестового состояния между перезагрузками.

Mock API должен использовать те же TypeScript-интерфейсы,
что и будущие сервисы REST API.

Тестовые данные должны соответствовать связям
и ограничениям схемы docs/database.dbml.

Доступ к LocalStorage осуществляется только
через отдельный сервис хранения данных.

Реальные пароли, персональные данные реальных пользователей
и секретные ключи сохранять в LocalStorage запрещено.

Тестовая авторизация не является полноценным
механизмом безопасности.

## 24. Конфигурация

Переключение между Mock API и REST API осуществляется
через переменные окружения.

```env
VITE_API_BASE_URL=http://localhost:8080/api
VITE_USE_MOCK_API=true
```

При VITE_USE_MOCK_API=true используются Mock-сервисы.

При VITE_USE_MOCK_API=false используются REST-сервисы.

Компоненты пользовательского интерфейса не должны
зависеть от конкретного источника данных.

## 25. Документирование серверной части

После реализации backend необходимо подготовить
документацию REST API с использованием OpenAPI и Swagger UI.

Документация должна содержать:

- Описание эндпоинтов.
- HTTP-методы.
- Параметры запросов.
- Форматы запросов.
- Форматы ответов.
- HTTP-статусы.
- Требования к авторизации.
- Примеры использования.

## 26. Ограничения разработки

При разработке запрещается без согласования:

- Изменять физическую модель базы данных.
- Изменять согласованные эндпоинты.
- Изменять структуру основных DTO.
- Добавлять онлайн-оплату.
- Добавлять новые роли пользователей.
- Изменять бизнес-правила оформления заявок.
- Добавлять функциональность, отсутствующую в требованиях.
- Начинать реализацию backend на текущем этапе.

При обнаружении противоречий между требованиями,
архитектурой, REST API и схемой базы данных необходимо
сообщить об этом разработчику.