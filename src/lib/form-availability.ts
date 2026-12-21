/** Availability of this form, as gestor-api reports it (GET /form/:type/availability). */
export interface FormAvailability {
	isOpen: boolean
	/** Only while closed: message of the closed page. */
	message: string | null
	/** While closed: next scheduled opening (ISO). */
	opensAt: string | null
	/** While open: next scheduled closing (ISO). */
	closesAt: string | null
}

/** Code gestor-api answers (403) when the form is closed. */
export const FORM_CLOSED_CODE = 'FORM_CLOSED'

const FORM_CLOSED_EVENT = 'form-availability:closed'

/** Tells the availability gate that the API rejected a request because the form closed. */
export function notifyFormClosed() {
	if (typeof window !== 'undefined') window.dispatchEvent(new Event(FORM_CLOSED_EVENT))
}

export function onFormClosed(listener: () => void) {
	window.addEventListener(FORM_CLOSED_EVENT, listener)
	return () => window.removeEventListener(FORM_CLOSED_EVENT, listener)
}

/** «15 de enero de 2027, 8:00 a. m.» in Colombia time. */
export function formatColombiaDate(iso: string) {
	return new Intl.DateTimeFormat('es-CO', {
		timeZone: 'America/Bogota',
		dateStyle: 'long',
		timeStyle: 'short',
	}).format(new Date(iso))
}
