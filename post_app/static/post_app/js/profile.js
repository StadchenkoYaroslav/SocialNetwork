
document.querySelectorAll("#userInfo form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
        event.preventDefault()

        const response = await fetch(form.action, {
            method: "POST",
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-CSRFToken": form.querySelector(
                    "input[name='csrfmiddlewaretoken']"
                ).value
            },
            body: new FormData(form)
        })

        const data = await response.json()

        if (data.success && data.redirect_url) {
            window.location.href = data.redirect_url
        }
    })
})
