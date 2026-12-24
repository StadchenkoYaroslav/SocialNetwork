
(function () {
    console.log("DELETE FRIEND JS LOADED")

    const removeFriendModal = document.querySelector("#removeFriendModal")
    const resetFriendBtn = document.querySelector("#resetFriendModal")
    const removeInputId = document.querySelector("#removeInputId")
    const removeInputType = document.querySelector("#removeInputType")

    const friendsSectionListElement = document.querySelector("#friendsSectionList")
    const friendsHomeElement = document.querySelector("#friendsHome")

    let selectedUserCard = null
    let isSendingFriend = false

    // AJAX-отправка форм
    function sendFriendForm(form, resultFunc) {
        if (!form) return

        form.addEventListener("submit", async function (event) {
            event.preventDefault()

            if (isSendingFriend) return

            const csrfInput = form.querySelector(
                "input[name='csrfmiddlewaretoken']"
            )

            const formData = new FormData(form)
            isSendingFriend = true

            try {
                const response = await fetch(form.getAttribute("action"), {
                    method: "POST",
                    headers: {
                        "X-Requested-With": "XMLHttpRequest",
                        "X-CSRFToken": csrfInput.value
                    },
                    body: formData
                })

                const data = await response.json()

                if (data.success) {

                    if (data.redirect_url) {
                        window.location.href = data.redirect_url
                        return
                    }

                    resultFunc(data)

                } else {
                    console.error("Дія не виконана:", data)
                }

            } catch (error) {
                console.error("Ошибка запроса:", error)
            } finally {
                isSendingFriend = false
            }
        })
    }

    // Обновление высоты карточек
    function updateFriendsCards() {
        document.querySelectorAll(".friends-card").forEach((section) => {
            const usersContainer = section.querySelector(".user-container")

            if (!usersContainer) return

            const usersCount = usersContainer.querySelectorAll(".user").length

            section.classList.toggle(
                "friends-card-empty",
                usersCount === 0
            )
        })
    }

    // Открытие модального окна удаления
    function createDeleteButtonEvent() {
        document.querySelectorAll(".delete-user").forEach((btn) => {
            if (btn.dataset.hasEvent === "True") return

            btn.addEventListener("click", () => {
                selectedUserCard =
                    btn.closest(".user") || btn.closest("#userInfo")

                if (!selectedUserCard) return

                const userId = selectedUserCard.dataset.id
                const action = btn.dataset.type

                if (!userId || !action) {
                    console.error("Не найден ID или действие", {
                        userId,
                        action
                    })
                    return
                }

                removeInputId.value = userId
                removeInputType.value = action

                removeFriendModal.classList.remove("hidden")
            })

            btn.dataset.hasEvent = "True"
        })
    }

    // AJAX-формы на странице друзей
    function bindFriendForms(container) {
        if (!container) return

        container.querySelectorAll(
            "form:not([data-ajax-bound])"
        ).forEach((form) => {
            form.dataset.ajaxBound = "true"

            sendFriendForm(form, (data) => {
                if (data.success) {
                    form.closest(".user")?.remove()
                    updateFriendsCards()
                }
            })
        })
    }

    // Открытие кнопок на динамически загруженных карточках
    createDeleteButtonEvent()
    bindFriendForms(friendsHomeElement)
    bindFriendForms(document.querySelector("#userInfo"))
    updateFriendsCards()

    if (friendsSectionListElement) {
        const observer = new MutationObserver(() => {
            createDeleteButtonEvent()
        })

        observer.observe(friendsSectionListElement, {
            childList: true,
            subtree: true
        })
    }

    if (friendsHomeElement) {
        const observer = new MutationObserver(() => {
            createDeleteButtonEvent()
            bindFriendForms(friendsHomeElement)
            updateFriendsCards()
        })

        observer.observe(friendsHomeElement, {
            childList: true,
            subtree: true
        })
    }

    // Подтверждение действия в модальном окне
    if (removeFriendModal) {
        sendFriendForm(
            removeFriendModal.querySelector("form"),
            (data) => {
                removeFriendModal.classList.add("hidden")

                if (selectedUserCard) {
                    if (selectedUserCard.id === "userInfo") {
                        location.reload()
                    } else {
                        const section = selectedUserCard.closest(".friends-card")

                        selectedUserCard.remove()
                        updateFriendsCards()

                        if (section) {
                            section.style.height = "auto"
                        }
                    }
                }

                selectedUserCard = null
            }
        )
    }

    // Закрытие модального окна
    if (resetFriendBtn) {
        resetFriendBtn.addEventListener("click", () => {
            removeFriendModal.classList.add("hidden")
        })
    }

    if (removeFriendModal) {
        removeFriendModal.addEventListener("click", (event) => {
            if (event.target === removeFriendModal) {
                removeFriendModal.classList.add("hidden")
            }
        })
    }

    // Доступ для friends.js
    window.bindFriendForms = bindFriendForms

})()
