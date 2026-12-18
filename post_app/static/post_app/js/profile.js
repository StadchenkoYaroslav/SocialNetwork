document.querySelectorAll('#userInfo form').forEach((form) => {
    sendingForm(form, (data) => {
        if (data.success) {
            window.location.reload()
        }
    })
})