

import { SvgXml, XmlProps } from "react-native-svg";

export default (props: Omit<XmlProps, "xml">) => {
  const strokeColor = String(props?.stroke || "#AAC4DD")
  const xml = `<svg width="200" height="200" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
<path opacity="0.2" d="M99.7517 0.000147118C154.98 -0.135214 199.861 44.5264 199.996 99.7547C200.132 154.983 155.47 199.864 100.242 200C45.0136 200.135 0.132456 155.473 -0.00290559 100.245C-0.138267 45.0166 44.5234 0.135508 99.7517 0.000147118ZM100.154 164.262C135.645 164.175 164.345 135.333 164.258 99.8423C164.172 64.3516 135.33 35.6512 99.8393 35.7381C64.3485 35.8251 35.6481 64.6666 35.7351 100.157C35.8221 135.648 64.6635 164.349 100.154 164.262Z" fill=${strokeColor}/>
</svg>
`;
  let prop = { ...props, xml: xml };
  return <SvgXml {...prop} />;
};
