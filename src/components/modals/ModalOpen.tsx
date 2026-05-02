import React from "react";
import { type WithTranslation, withTranslation } from "react-i18next";

import Modal from "./Modal";
import { FEATURE_DISABLED_MESSAGE } from "../../libs/terra-cognita";

type ModalOpenInternalProps = {
  isOpen: boolean
  onOpenToggle(): void
  onStyleOpen(...args: unknown[]): unknown
  fileHandle: FileSystemFileHandle | null
} & WithTranslation;

class ModalOpenInternal extends React.Component<ModalOpenInternalProps> {
  render() {
    const t = this.props.t;

    return (
      <Modal
        data-wd-key="modal:open"
        isOpen={this.props.isOpen}
        onOpenToggle={this.props.onOpenToggle}
        title={t("Open Style")}
      >
        <section className="maputnik-modal-section">
          <h1>{t("Open Style")}</h1>
          <div className="maputnik-save-status maputnik-save-status--error">
            <strong>{t("Feature disabled")}</strong>
            <p>{t(FEATURE_DISABLED_MESSAGE)}</p>
          </div>
        </section>
      </Modal>
    );
  }
}

const ModalOpen = withTranslation()(ModalOpenInternal);
export default ModalOpen;
