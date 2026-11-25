import { Button, Form } from 'react-bootstrap';

import { DEFAULT_IMAGE } from '../components/DeviceMedia';

export function AddPage() {
  return <section className="page add-page" aria-label="Добавление устройства">
    <Form className="add-form" onSubmit={(event) => event.preventDefault()}>
      <fieldset disabled>
        <section className="form-section">
          <h3 className="section-label">МЕДИА</h3>
          <div className="upload-field">
            <span className="field-label" id="image-label">ИЗОБРАЖЕНИЕ УСТРОЙСТВА</span>
            <div className="upload-box upload-box-img">
              <img className="media-preview" src={DEFAULT_IMAGE} alt="Изображение устройства по умолчанию" />
              <span className="upload-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="4" /><circle cx="17" cy="17" r="3" /><path d="M6 35L16 25L23 32L29 26L42 39" /></svg>
              </span>
              <span className="upload-text">Добавить изображение</span>
              <Form.Control className="media-picker" type="file" name="image" accept="image/jpeg,image/png,image/webp" aria-labelledby="image-label" disabled />
            </div>
          </div>
          <div className="upload-field">
            <span className="field-label" id="video-label">ВИДЕО УСТРОЙСТВА</span>
            <div className="upload-box upload-box-video">
              <img className="media-preview" src={DEFAULT_IMAGE} alt="" />
              <span className="upload-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48"><rect x="5" y="12" width="28" height="24" rx="4" /><path d="M33 20L43 14V34L33 28V20Z" /></svg>
              </span>
              <span className="upload-text">Добавить короткое видео</span>
              <Form.Control className="media-picker" type="file" name="video" accept="video/mp4,video/webm" aria-labelledby="video-label" disabled />
            </div>
          </div>
        </section>
        <section className="form-section">
          <h3 className="section-label">ИНФОРМАЦИЯ</h3>
          <Form.Label>НАЗВАНИЕ УСТРОЙСТВА
            <Form.Control type="text" name="title" placeholder="Введите название" maxLength={255} disabled />
          </Form.Label>
          <Form.Label>МОДЕЛЬ
            <Form.Control type="text" name="model" placeholder="Введите модель" maxLength={100} disabled />
          </Form.Label>
        </section>
        <Button className="btn-apply" variant="" type="submit" disabled>Далее</Button>
      </fieldset>
    </Form>
  </section>;
}
