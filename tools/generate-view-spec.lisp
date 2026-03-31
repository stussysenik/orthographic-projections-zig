(defparameter *sheet-specs*
  '(("third-angle"
      "Third-angle"
      "ASME"
      "Top sits above front. Right view sits to the right of front."
      (("iso" "Axonometric" 1 1)
       ("top" "Top" 1 2)
       ("front" "Front" 2 2)
       ("right" "Right" 2 3)))
    ("first-angle"
      "First-angle"
      "ISO"
      "Top sits below front. Right view shifts to the left of front."
      (("right" "Right" 1 1)
       ("front" "Front" 1 2)
       ("iso" "Axonometric" 2 1)
       ("top" "Top" 2 2)))))

(defun script-root ()
  (make-pathname
   :directory (pathname-directory (or *load-truename* *compile-file-truename*))
   :name nil
   :type nil))

(defun write-view (stream view)
  (destructuring-bind (id title row column) view
    (format stream
            "        { \"id\": \"~a\", \"title\": \"~a\", \"row\": ~d, \"column\": ~d }"
            id title row column)))

(defun write-standard (stream entry is-last)
  (destructuring-bind (key label convention note views) entry
    (format stream "    \"~a\": {~%" key)
    (format stream "      \"label\": \"~a\",~%" label)
    (format stream "      \"convention\": \"~a\",~%" convention)
    (format stream "      \"note\": \"~a\",~%" note)
    (format stream "      \"views\": [~%")
    (loop
      for view in views
      for index from 0
      do (write-view stream view)
         (if (< index (1- (length views)))
             (format stream ",~%")
             (format stream "~%")))
    (format stream "      ]~%")
    (format stream "    }~:[,~;~]~%" is-last)))

(let* ((root (script-root))
       (output (merge-pathnames #P"../src/generated/view-spec.json" root)))
  (ensure-directories-exist output)
  (with-open-file (stream
                   output
                   :direction :output
                   :if-exists :supersede
                   :if-does-not-exist :create)
    (format stream "{~%")
    (format stream "  \"standards\": {~%")
    (loop
      for entry in *sheet-specs*
      for index from 0
      do (write-standard stream entry (= index (1- (length *sheet-specs*)))))
    (format stream "  }~%")
    (format stream "}~%"))
  (format t "Wrote ~a~%" output))
