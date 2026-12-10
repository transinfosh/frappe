import EmailContent from "@framework/ui/components/ActivityTimeline/EmailContent.vue"

describe("Timeline email content", () => {
	it("keeps the default height cap and accepts an inherited override", () => {
		cy.mount(EmailContent, { props: { content: "<p>Email</p>" } })
		cy.get("iframe").should("have.css", "max-height", "500px")
		cy.document().then((doc) => doc.body.style.setProperty("--timeline-email-max-height", "900px"))
		cy.get("iframe").should("have.css", "max-height", "900px")
		cy.document().then((doc) => doc.body.style.removeProperty("--timeline-email-max-height"))
	})

	it("bubbles the image sources and the selected index to the host", () => {
		const first = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
		const second = first + "#second"
		const onPreview = cy.stub()
		cy.mount(EmailContent, {
			props: { content: `<img src="${first}"><img src="${second}"><p>Email</p>` },
		})
		cy.get<HTMLIFrameElement>("iframe")
			.should(($frame) => expect($frame[0].style.height).to.match(/px$/))
			.then(($frame) => {
				const frame = $frame[0]
				frame.parentElement!.addEventListener("timeline:image-preview", onPreview)
				const doc = frame.contentDocument!
				cy.wrap(doc.querySelector("p")).trigger("dblclick", { eventConstructor: "MouseEvent" })
				cy.wrap(doc.querySelectorAll("img")[1]).trigger("dblclick", { eventConstructor: "MouseEvent" })
			})
		cy.then(() => {
			expect(onPreview).to.have.been.calledOnce
			expect(onPreview.firstCall.args[0].detail).to.deep.equal({ images: [first, second], index: 1 })
		})
	})
})
