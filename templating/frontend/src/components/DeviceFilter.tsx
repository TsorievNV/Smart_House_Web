import { Button, Form } from 'react-bootstrap';
import type { DeviceFilters } from '../types';

interface Props {
  value: DeviceFilters;
  onChange: (value: DeviceFilters) => void;
  onApply: () => void;
}

export function DeviceFilter({ value, onChange, onApply }: Props) {
  return <Form className="filter-form" onSubmit={(event) => { event.preventDefault(); onApply(); }}>
    <div className="filter-card">
      <div className="filter-header">
        <label className="filter-label" htmlFor="mean-max">МАТЕМАТИЧЕСКОЕ ОЖИДАНИЕ</label>
        <output className="filter-value accent" htmlFor="mean-max">{value.meanMax} ГБ</output>
      </div>
      <Form.Control id="mean-max" type="range" name="mean_max" min={0} max={35} step={0.5}
        className="filter-range" value={value.meanMax}
        onChange={(event) => onChange({ meanMax: Number(event.target.value) })} />
      <div className="filter-scale"><span>0 ГБ</span><span>35 ГБ</span></div>
      <Button type="submit" variant="" className="btn-apply">ПРИМЕНИТЬ</Button>
    </div>
  </Form>;
}
